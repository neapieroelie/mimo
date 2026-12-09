// Saved game state (persisted to localStorage). Gameplay rules live in ./logic.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { STARTING_ROOM, STARTING_OUTFIT, XP_RULES } from '../config/progression.js';
import { clothingById } from '../config/assets.js';
import { levelForPoints, levelInfo, levelsGained, pointsForAssessment, unlockedAt } from './logic/progression.js';
import { pickClutter, findClutterSpot, relocateCovered, hashString } from './logic/clutter.js';
import { resolvePlacement, dependents, fromCell } from './logic/placement.js'; // eslint-disable-line no-unused-vars
import { turn, unturn } from './logic/shapes.js';
import { todayLocal } from './logic/receipts.js';
import { NOTES_KEPT } from '../config/journal.js';
import { DEFAULT_LOOK } from '../config/look.js';
import { furnitureById } from '../config/assets.js';
import { actorPositions } from './logic/actors.js';
import { CLUTTER } from '../config/progression.js';
import { START_ROOM, roomById } from '../config/rooms.js';
import { isRoomUnlocked, doorwaysFor, geomFor, activateRoom, fitToRoom } from './logic/rooms.js';
import { whereIs, copiesLeft, withinOwnership } from './logic/ownership.js';

/** What clutter must avoid in a room: where the character and pet stand, and the doorways. */
const keepClear = (placed, roomId) => ({ points: actorPositions(placed, geomFor(roomId)).points, rects: doorwaysFor(roomId).rects });

export const SAVE_KEY = 'mimo-save-v1';
const uid = (p = 'p') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

/**
 * Put a layout into a room, skipping anything that doesn't fit (or, with
 * `skipExisting`, that the room already has). Returns the new `placed` list.
 */
function furnish(placed, layout, roomId, { skipExisting = false } = {}) {
  const out = [...placed];
  const room = geomFor(roomId);
  const doorways = doorwaysFor(roomId);
  const have = new Set(placed.map((p) => p.itemId));
  for (const s of layout) {
    if (skipExisting && have.has(s.itemId)) continue;
    let opts = { pos: s.pos, deg: s.deg || 0, wall: s.wall, along: s.along };
    if (s.on) {
      // decor on another item of the layout: aim at a spot on its top
      const host = out.find((p) => p.itemId === s.on && p.layer === 'floor');
      if (!host) continue;
      const [lx, lz] = turn(s.local || [0, 0], host.deg || 0);
      opts = { pos: [host.pos[0] + lx, host.pos[1] + lz], deg: (host.deg || 0) + (s.deg || 0) };
    }
    const res = resolvePlacement(out, s.itemId, { ...opts, doorways }, room);
    if (!res.valid) continue;
    out.push({ uid: uid(), ...res.placement });
  }
  return out;
}

/** Saves before v5 used 1 m cells and quarter turns: convert to positions and degrees. */
function fromCells(placed) {
  const byUid = Object.fromEntries(placed.map((p) => [p.uid, p]));
  const out = [];
  for (const p of placed) {
    if (p.pos || p.along != null || p.local) { out.push(p); continue; }
    const { uid: id, itemId, layer } = p;
    if (layer === 'wall') { out.push({ uid: id, itemId, layer, wall: p.wall, along: (p.cell?.[0] ?? 0) + 0.5 }); continue; }
    if (layer === 'surface') {
      const host = byUid[p.surfaceOf];
      const hostItem = host && furnitureById[host.itemId];
      if (!host || !hostItem) continue;
      const hp = fromCell(host.itemId, host.cell, host.rot || 0);
      const hr = hp.deg * (Math.PI / 180);
      const f = (host.rot || 0) % 2 ? [hostItem.footprint[1], hostItem.footprint[0]] : hostItem.footprint;
      const reach = Math.min(f[0], f[1]) / 2 - 0.15;
      const oz = Math.max(-reach, Math.min(reach, hostItem.surface?.z || 0));
      const at = [p.cell[0] + 0.5 + oz * Math.sin(hr), p.cell[1] + 0.5 + oz * Math.cos(hr)];
      out.push({ uid: id, itemId, layer, surfaceOf: p.surfaceOf, local: unturn([at[0] - hp.pos[0], at[1] - hp.pos[1]], hp.deg), deg: ((p.rot || 0) * 90 - hp.deg + 360) % 360 });
      continue;
    }
    out.push({ uid: id, itemId, layer, ...fromCell(itemId, p.cell, p.rot || 0) });
  }
  return out;
}
/** What a room looks like the first time you walk in. */
const startingLayout = (roomId) => [...(roomId === START_ROOM ? STARTING_ROOM : []), ...(roomById[roomId]?.basics || [])];

/** Where every piece of furniture is, across the whole house: itemId → [{ roomId, uid }]. */
export function houseWhere(s = useGame.getState()) {
  const rooms = { [s.currentRoom]: s.placed };
  for (const [id, d] of Object.entries(s.roomData || {})) if (id !== s.currentRoom) rooms[id] = d.placed;
  return whereIs(rooms);
}

/** A room's first layout, minus anything you've already put somewhere else. */
const firstLayout = (roomId, s) => withinOwnership(startingLayout(roomId), houseWhere(s));

const previews = new Map();
/** A room's furniture for showing it from next door: its saved layout, or how it will look when it opens. */
export function roomLayoutFor(roomId) {
  const s = useGame.getState();
  if (roomId === s.currentRoom) return s.placed;
  if (s.roomData[roomId]) return s.roomData[roomId].placed;
  const layout = firstLayout(roomId, s);
  const key = `${roomId}|${layout.map((l) => l.itemId).join(',')}`;
  if (!previews.has(key)) previews.set(key, furnish([], layout, roomId));
  return previews.get(key);
}

function startingRoom() {
  return furnish([], startingLayout(START_ROOM), START_ROOM);
}

const initialState = () => ({
  initialized: true,
  /** XP. Drives your level; cleaning the room takes you back to the start of your current level. */
  lifetimePoints: 0,
  /** What changed your XP, newest first: { id, at, kind: 'receipt' | 'page' | 'goal' | 'clean', amount, label } */
  xpLog: [],
  lastSeenLevel: 1,
  /** The room you're in. `placed` and `clutter` always hold THIS room's things. */
  currentRoom: START_ROOM,
  placed: startingRoom(),
  clutter: [],
  /** The other rooms' things, kept while you're elsewhere: { [roomId]: { placed, clutter } } */
  roomData: {},
  /** Items put away when doors were added to an old save (shown once as a toast). */
  doorwayNotice: 0,
  outfit: { ...STARTING_OUTFIT },
  /** How the character looks: skin, hair, face, extras (src/config/look.js). */
  look: { ...DEFAULT_LOOK },
  purchases: [],
  /** Free-writing journal pages: { id, createdAt, updatedAt, date, text, mood, prompt }. */
  journalPages: [],
  /**
   * What matters to the player (sent with every assessment, so Mimo judges by THEIR values):
   * matters / workingOn = chosen chips, *Text = their own words, enough = their idea of enough,
   * notes = corrections Mimo remembers: { id, date, item, category, said }.
   */
  profile: { matters: [], mattersText: '', workingOn: [], workingText: '', enough: '', notes: [], goals: [] },
  /** The hands-on tutorial: step index, or 'done'. */
  tutorial: 0,
  fingerprints: [],
  imageHashes: [],
});

export const useGame = create(
  persist(
    (set, get) => ({
      ...initialState(),

      // ── Journal ─────────────────────────────────────────
      isDuplicate({ fingerprint, imageHash }) {
        const { fingerprints, imageHashes, purchases } = get();
        if (fingerprint && fingerprints.includes(fingerprint)) return purchases.find((p) => p.fingerprint === fingerprint) || true;
        if (imageHash && imageHashes.includes(imageHash)) return purchases.find((p) => p.imageHash === imageHash) || true;
        return false;
      },

      /**
       * Apply a confirmed assessment. Idempotent per receipt fingerprint:
       * a duplicate never awards points or clutter twice.
       */
      applyAssessment({ receipt, items, overallMessage, aiMode, fingerprint, imageHash }) {
        const state = get();
        if (state.isDuplicate({ fingerprint, imageHash })) return { duplicate: true };

        const pts = pointsForAssessment(items);
        const excess = items.filter((i) => i.verdict === 'excess');
        const seed = hashString(fingerprint + Date.now());
        const roomSpace = Math.max(0, CLUTTER.maxPiecesInRoom - state.clutter.length);
        const assetIds = pickClutter(excess, seed).slice(0, roomSpace);
        const purchaseId = uid('buy');
        let clutter = state.clutter;
        const avoid = keepClear(state.placed, state.currentRoom);
        const added = [];
        assetIds.forEach((assetId, n) => {
          const id = uid('mess');
          const spot = findClutterSpot(state.placed, clutter, avoid, seed + n * 97);
          const piece = { id, assetId, spot, sourcePurchaseId: purchaseId, createdAt: Date.now() };
          clutter = [...clutter, piece];
          added.push(piece);
        });

        const before = state.lifetimePoints;
        const after = before + pts.total;
        const purchase = {
          id: purchaseId,
          createdAt: Date.now(),
          store: receipt.store,
          date: receipt.date,
          currency: receipt.currency,
          total: receipt.total,
          items: items.map(({ id, name, quantity, price, category, reflection, verdict, explanation, factors, clarification }) => ({
            id, name, quantity, price, category, reflection, verdict, explanation, factors, clarification,
          })),
          overallMessage,
          aiMode,
          pointsAwarded: pts.total,
          clutterAdded: added.map((a) => a.assetId),
          fingerprint,
          imageHash: imageHash || null,
        };
        set({
          lifetimePoints: after,
          xpLog: [{ id: uid('xp'), at: Date.now(), kind: 'receipt', amount: pts.total, label: receipt.store || 'Receipt', ref: purchaseId }, ...(state.xpLog || [])].slice(0, 200),
          clutter,
          purchases: [purchase, ...state.purchases],
          fingerprints: [...state.fingerprints, fingerprint],
          imageHashes: imageHash ? [...state.imageHashes, imageHash] : state.imageHashes,
        });
        return { duplicate: false, points: pts, clutterAdded: added, levelsGained: levelsGained(before, after), purchase };
      },

      markLevelSeen() {
        set({ lastSeenLevel: levelForPoints(get().lifetimePoints) });
      },

      // ── Rooms ───────────────────────────────────────────
      /** Walk through a door. New rooms start empty. Returns false if the room is still locked. */
      switchRoom(roomId) {
        const s = get();
        if (!roomById[roomId] || roomId === s.currentRoom) return false;
        if (!isRoomUnlocked(roomId, levelForPoints(s.lifetimePoints))) return false;
        // first visit: the room comes with its basics
        const next = s.roomData[roomId] || { placed: furnish([], firstLayout(roomId, s), roomId), clutter: [] };
        const roomData = { ...s.roomData, [s.currentRoom]: { placed: s.placed, clutter: s.clutter } };
        delete roomData[roomId];
        activateRoom(roomId);
        set({ currentRoom: roomId, placed: next.placed, clutter: next.clutter, roomData });
        return true;
      },
      clearDoorwayNotice() { set({ doorwayNotice: 0 }); },

      // ── Room ────────────────────────────────────────────
      /** Place a piece from the catalogue (null if you've already placed all you own of it). */
      placeItem(placement) {
        if (copiesLeft(placement.itemId, houseWhere(get())) <= 0) return null;
        const p = { uid: uid(), ...placement };
        set((s) => {
          const placed = [...s.placed, p];
          return { placed, clutter: relocateCovered(placed, s.clutter, keepClear(placed, s.currentRoom)) };
        });
        return p.uid;
      },
      moveItem(uidToMove, placement) {
        set((s) => {
          if (!s.placed.some((p) => p.uid === uidToMove)) return {};
          // decor on top keeps its spot relative to the item, so it rides along
          const placed = s.placed.map((p) => (p.uid === uidToMove ? { uid: p.uid, ...placement } : p));
          return { placed, clutter: relocateCovered(placed, s.clutter, keepClear(placed, s.currentRoom)) };
        });
      },
      /**
       * Move a piece here from another room. Anything standing on it there is put away.
       * Returns how many things were put away, or null if it isn't there.
       */
      bringItem(fromRoom, fromUid, placement) {
        const s = get();
        const there = s.roomData[fromRoom]?.placed || [];
        const piece = there.find((p) => p.uid === fromUid);
        if (!piece || fromRoom === s.currentRoom) return null;
        const deps = new Set(dependents(there, fromUid).map((d) => d.uid));
        const left = there.filter((p) => p.uid !== fromUid && !deps.has(p.uid));
        const placed = [...s.placed, { uid: piece.uid, ...placement }]; // same uid: a lamp stays on, the TV keeps its channel
        set({
          roomData: { ...s.roomData, [fromRoom]: { ...s.roomData[fromRoom], placed: left } },
          placed,
          clutter: relocateCovered(placed, s.clutter, keepClear(placed, s.currentRoom)),
        });
        return deps.size;
      },
      removeItem(uidToRemove) {
        set((s) => {
          const deps = new Set(dependents(s.placed, uidToRemove).map((d) => d.uid));
          return { placed: s.placed.filter((p) => p.uid !== uidToRemove && !deps.has(p.uid)) };
        });
      },

      // ── Journal pages (free writing) ─────────────────────
      savePage({ id, text, mood = null, prompt = null }) {
        const clean = (text || '').trim();
        if (!clean) return null;
        const now = Date.now();
        const pages = get().journalPages || [];
        if (id && pages.some((p) => p.id === id)) {
          set({ journalPages: pages.map((p) => (p.id === id ? { ...p, text: clean, mood, prompt, updatedAt: now } : p)) });
          return id;
        }
        const page = { id: uid('page'), createdAt: now, updatedAt: now, date: todayLocal(), text: clean, mood, prompt };
        // the first page each day earns XP
        const firstToday = !pages.some((p) => p.date === page.date);
        set({ journalPages: [page, ...pages] });
        if (firstToday) get().addXp(XP_RULES.journalPage, 'page', 'Journal page');
        return page.id;
      },
      /** Earn (or lose) XP, logged for the journal. Returns the levels gained. */
      addXp(amount, kind, label) {
        const s = get();
        const before = s.lifetimePoints;
        const after = Math.max(0, before + amount);
        set({ lifetimePoints: after, xpLog: [{ id: uid('xp'), at: Date.now(), kind, amount, label }, ...(s.xpLog || [])].slice(0, 200) });
        const levels = levelsGained(before, after);
        return levels;
      },
      /** A goal you set (Journal → Goals). The first few each day earn XP. Returns the XP earned. */
      addGoal(text) {
        const clean = (text || '').trim().slice(0, 140);
        if (!clean) return null;
        const p = { ...initialState().profile, ...get().profile };
        const today = todayLocal();
        const goal = { id: uid('goal'), text: clean, date: today, done: false };
        const rewardedToday = (p.goals || []).filter((g) => g.date === today && g.xp).length;
        const xp = rewardedToday < XP_RULES.goalsPerDay ? XP_RULES.goal : 0;
        set({ profile: { ...p, goals: [{ ...goal, xp }, ...(p.goals || [])] } });
        const levels = xp ? get().addXp(xp, 'goal', 'Goal set') : [];
        return { xp, levels };
      },
      toggleGoal(id) {
        const p = { ...initialState().profile, ...get().profile };
        set({ profile: { ...p, goals: (p.goals || []).map((g) => (g.id === id ? { ...g, done: !g.done } : g)) } });
      },
      removeGoal(id) {
        const p = { ...initialState().profile, ...get().profile };
        set({ profile: { ...p, goals: (p.goals || []).filter((g) => g.id !== id) } });
      },
      setTutorial(step) { set({ tutorial: step }); },
      setProfile(patch) {
        set({ profile: { ...initialState().profile, ...get().profile, ...patch } });
      },
      /** Remember a correction ("for me, cards for my collection are planned"). */
      rememberNote({ item, category, said }) {
        const text = (said || '').trim().slice(0, 240);
        if (!text) return;
        const p = { ...initialState().profile, ...get().profile };
        const note = { id: uid('note'), date: todayLocal(), item: (item || '').slice(0, 60), category: category || 'other', said: text };
        set({ profile: { ...p, notes: [note, ...p.notes].slice(0, NOTES_KEPT) } });
      },
      forgetNote(id) {
        const p = { ...initialState().profile, ...get().profile };
        set({ profile: { ...p, notes: p.notes.filter((n) => n.id !== id) } });
      },
      deletePage(id) {
        set({ journalPages: (get().journalPages || []).filter((p) => p.id !== id) });
      },

      // ── Cleaning ───────────────────────────────────────
      /**
       * Clean the whole room. It costs the XP you've made in your current level:
       * you start the level over, but never drop a level ("Your Room is Dirty!").
       */
      cleanRoom() {
        const s = get();
        if (!s.clutter.length) return { ok: false, reason: 'nothing' };
        const cost = levelInfo(s.lifetimePoints).pointsIntoLevel;
        set({
          clutter: [],
          lifetimePoints: s.lifetimePoints - cost,
          xpLog: [{ id: uid('xp'), at: Date.now(), kind: 'clean', amount: -cost, label: 'Cleaned your room' }, ...(s.xpLog || [])].slice(0, 200),
        });
        return { ok: true, cost, removed: s.clutter.length };
      },

      // ── Character ──────────────────────────────────────
      equip(clothingId) {
        const c = clothingById[clothingId];
        if (!c) return;
        const { clothing } = unlockedAt(levelForPoints(get().lifetimePoints));
        if (!clothing.has(clothingId)) return;
        set((s) => ({ outfit: { ...s.outfit, [c.slot]: clothingId } }));
      },
      unequip(slot) {
        set((s) => ({ outfit: { ...s.outfit, [slot]: null } }));
      },
      setLook(patch) {
        set((s) => ({ look: { ...DEFAULT_LOOK, ...s.look, ...patch } }));
      },

      // ── Prototype tools (testing only) ─────────────────
      devAddPoints(n) {
        set((s) => ({ lifetimePoints: s.lifetimePoints + n }));
      },
      devAddClutter(n, category = 'other') {
        const s = get();
        const ids = pickClutter(Array.from({ length: n }, () => ({ category })), Date.now(), { ...CLUTTER, maxPiecesPerReceipt: n });
        let clutter = s.clutter;
        const avoid = keepClear(s.placed, s.currentRoom);
        ids.slice(0, Math.max(0, CLUTTER.maxPiecesInRoom - clutter.length)).forEach((assetId, k) => {
          clutter = [...clutter, { id: uid('mess'), assetId, spot: findClutterSpot(s.placed, clutter, avoid, Date.now() + k * 31), sourcePurchaseId: 'dev', createdAt: Date.now() }];
        });
        set({ clutter });
      },
      resetSave() {
        activateRoom(START_ROOM);
        set(initialState());
      },
    }),
    {
      name: SAVE_KEY,
      version: 7,
      storage: createJSONStorage(() => localStorage),
      // Older saves: v1 had one room; v2–v4 had 6 × 6 m rooms on a 1 m grid.
      // v5: rooms have their own sizes, furniture has free positions and angles.
      // v6: the move-in / temptations / chores experiment (Dec 2026), since removed.
      // v7: Mimo is one room again (the bedroom) and XP is one number.
      migrate(persisted, version) {
        if (!persisted) return persisted;
        let state = persisted;
        if (version < 5) {
          state = version < 2 ? { ...persisted, currentRoom: START_ROOM, roomData: {} } : persisted;
          let removed = 0;
          const update = (roomId, data) => {
            const fitted = fitToRoom(fromCells(data.placed || []), roomId);
            removed += fitted.removed.length;
            const placed = furnish(fitted.placed, roomById[roomId]?.basics || [], roomId, { skipExisting: true });
            const clutter = relocateCovered(placed, data.clutter || [], keepClear(placed, roomId), geomFor(roomId));
            return { ...data, placed, clutter };
          };
          const roomData = Object.fromEntries(Object.entries(state.roomData || {}).map(([id, d]) => [id, update(id, d)]));
          const here = update(state.currentRoom || START_ROOM, { placed: state.placed, clutter: state.clutter });
          state = { ...state, currentRoom: state.currentRoom || START_ROOM, placed: here.placed, clutter: here.clutter, roomData, doorwayNotice: (state.doorwayNotice || 0) + removed };
        }
        if (version < 7) state = toOneRoom(state);
        return state;
      },
    },
  ),
);

/**
 * v7: keep only the bedroom (whatever was in other rooms goes back to the catalogue),
 * drop the removed experiment's state, and keep only receipt mess.
 */
export function toOneRoom(state) {
  const bedroom = (state.currentRoom || START_ROOM) === START_ROOM
    ? { placed: state.placed || [], clutter: state.clutter || [] }
    : state.roomData?.[START_ROOM] || { placed: [], clutter: [] };
  const { availablePoints, moveIn, jar, wishlist, temptLog, doorstep, chores, ...rest } = state; // eslint-disable-line no-unused-vars
  const clutter = (bedroom.clutter || []).filter((c) => !c.stuff && c.sourcePurchaseId !== 'forgot' && c.sourcePurchaseId !== 'move-in');
  return {
    ...rest,
    currentRoom: START_ROOM,
    placed: bedroom.placed || [],
    clutter,
    roomData: {},
    xpLog: rest.xpLog || [],
    profile: { ...initialState().profile, ...(rest.profile || {}) },
    tutorial: (rest.purchases || []).length ? 'done' : 0,
  };
}

// the current room's size follows the saved room
activateRoom(useGame.getState().currentRoom || START_ROOM);

// test hook (screenshots / browser checks), like window.__mimoActor
if (typeof window !== 'undefined') window.__mimoGame = useGame;
