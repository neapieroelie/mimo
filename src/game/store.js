// Saved game state (persisted to localStorage). Gameplay rules live in ./logic.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { STARTING_ROOM, STARTING_OUTFIT } from '../config/progression.js';
import { clothingById } from '../config/assets.js';
import { levelForPoints, levelsGained, pointsForAssessment, cleaningCost, unlockedAt } from './logic/progression.js';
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
import { MOVE_IN_STUFF, MOVE_IN_BONUS, TEMPT_POINTS, WISHLIST_WAIT_SEC } from '../config/loop.js';
import { sortOutcome, moveInLeft, offerById } from './logic/loop.js';
import { CHORE_RULES } from '../config/chores.js';
import { choreById, overdue, listFinished } from './logic/chores.js';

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

/** Move-in day: the things you arrived with, scattered on the bedroom floor. */
function moveInClutter(placed, seed = Date.now()) {
  const room = geomFor(START_ROOM);
  const avoid = keepClear(placed, START_ROOM);
  let clutter = [];
  MOVE_IN_STUFF.forEach((k, n) => {
    const spot = findClutterSpot(placed, clutter, avoid, seed + n * 97, room);
    if (!spot) return;
    clutter = [...clutter, { id: uid('stuff'), assetId: k.asset, spot, sourcePurchaseId: 'move-in', createdAt: Date.now(), stuff: { kind: k.id, moveIn: true } }];
  });
  return clutter;
}

const initialState = () => {
  const placed = startingRoom();
  return {
  initialized: true,
  lifetimePoints: 0,
  availablePoints: 0,
  lastSeenLevel: 1,
  /** The room you're in. `placed` and `clutter` always hold THIS room's things. */
  currentRoom: START_ROOM,
  placed,
  /** Mess on the floor. Pieces with `stuff` are things to sort (move-in day, parcels you bought). */
  clutter: moveInClutter(placed),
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
  profile: { matters: [], mattersText: '', workingOn: [], workingText: '', enough: '', notes: [] },
  fingerprints: [],
  imageHashes: [],
  /** Move-in day: 'todo' → 'done' (old saves: 'skipped'). sorted = { keep: 2, donate: 3, … } */
  moveIn: { status: 'todo', introSeen: false, sorted: {} },
  /** Pretend money: saved = not spent (skipped, let go, sold, returned); spent = bought. */
  jar: { saved: 0, spent: 0 },
  /** Temptations put on hold: { id, offerId, price, addedAt, readyAt } */
  wishlist: [],
  /** What you did with each temptation, newest first: { offerId, choice, at, price } */
  temptLog: [],
  /** Parcels that arrived when there was no floor space left (delivered as space frees up). */
  doorstep: [],
  /** To-dos: the current list ({ id, room, done }), how many lists so far, chores done in total. */
  chores: { list: [], round: 0, total: 0, clock: 0, forgotten: 0 },
  };
};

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
          availablePoints: state.availablePoints + pts.total,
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
        set({ journalPages: [page, ...pages] });
        return page.id;
      },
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

      // ── The everyday game: points, sorting, temptations ───
      /** Add points; returns the levels gained (for the celebration). */
      addPoints(n) {
        if (!n) return [];
        const s = get();
        const before = s.lifetimePoints;
        set({ lifetimePoints: before + n, availablePoints: s.availablePoints + n });
        return levelsGained(before, before + n);
      },
      seeMoveInIntro() { set((s) => ({ moveIn: { ...s.moveIn, introSeen: true } })); },
      /**
       * Decide what happens to a thing on the floor. Returns { points, money, levels,
       * finishedMoveIn } or null if it can't be done.
       */
      sortStuff(id, action) {
        const s = get();
        const piece = s.clutter.find((c) => c.id === id && c.stuff);
        const out = piece && sortOutcome(piece.stuff, action);
        if (!out) return null;
        let clutter = s.clutter.filter((c) => c.id !== id);
        let doorstep = s.doorstep || [];
        if (doorstep.length) { // a parcel that was waiting gets the free space
          const [next, ...rest] = doorstep;
          const spot = findClutterSpot(s.placed, clutter, keepClear(s.placed, s.currentRoom), Date.now());
          if (spot) { clutter = [...clutter, { ...next, spot }]; doorstep = rest; }
        }
        let moveIn = s.moveIn;
        let points = out.points;
        let finishedMoveIn = false;
        if (piece.stuff.moveIn) {
          moveIn = { ...moveIn, sorted: { ...moveIn.sorted, [action]: (moveIn.sorted?.[action] || 0) + 1 } };
          if (moveIn.status === 'todo' && moveInLeft(clutter) === 0) {
            moveIn = { ...moveIn, status: 'done' };
            points += MOVE_IN_BONUS;
            finishedMoveIn = true;
          }
        }
        set({ clutter, doorstep, moveIn, jar: { ...s.jar, saved: s.jar.saved + out.money } });
        const levels = get().addPoints(points);
        return { ...out, points, levels, finishedMoveIn, action };
      },
      /** A parcel for something you bought arrives on the floor (or waits at the door). */
      deliver(offer, { wished = false, price = offer.price } = {}) {
        const s = get();
        const piece = { id: uid('parcel'), assetId: offer.asset, sourcePurchaseId: 'temptation', createdAt: Date.now(), stuff: { kind: 'parcel', offerId: offer.id, price, wished } };
        const spot = s.clutter.length < CLUTTER.maxPiecesInRoom && findClutterSpot(s.placed, s.clutter, keepClear(s.placed, s.currentRoom), Date.now());
        if (spot) { set({ clutter: [...s.clutter, { ...piece, spot }] }); return true; }
        set({ doorstep: [...(s.doorstep || []), piece] });
        return false;
      },
      /**
       * What you did with a temptation: 'buy' | 'wish' | 'skip' | 'ignore'.
       * Returns { points, levels, delivered }.
       */
      decideOffer(offerId, choice) {
        const offer = offerById[offerId];
        if (!offer) return null;
        const s = get();
        const now = Date.now();
        const log = [{ offerId, choice, at: now, price: offer.price }, ...(s.temptLog || [])].slice(0, 60);
        let delivered;
        if (choice === 'buy') {
          set({ temptLog: log, jar: { ...s.jar, spent: s.jar.spent + offer.price } });
          delivered = get().deliver(offer);
        } else if (choice === 'wish') {
          const wish = { id: uid('wish'), offerId, price: offer.price, addedAt: now, readyAt: now + WISHLIST_WAIT_SEC * 1000 };
          set({ temptLog: log, wishlist: [...(s.wishlist || []), wish] });
        } else if (choice === 'skip') {
          set({ temptLog: log, jar: { ...s.jar, saved: s.jar.saved + offer.price } });
        } else {
          set({ temptLog: log });
        }
        const points = TEMPT_POINTS[choice] || 0;
        return { points, levels: get().addPoints(points), delivered };
      },
      /** After the wait: buy it after all, or let it go. */
      resolveWish(wishId, buy) {
        const s = get();
        const wish = (s.wishlist || []).find((w) => w.id === wishId);
        const offer = wish && offerById[wish.offerId];
        if (!offer) return null;
        const wishlist = s.wishlist.filter((w) => w.id !== wishId);
        const log = [{ offerId: offer.id, choice: buy ? 'buyAfterWait' : 'letGo', at: Date.now(), price: wish.price }, ...(s.temptLog || [])].slice(0, 60);
        let delivered;
        if (buy) {
          set({ wishlist, temptLog: log, jar: { ...s.jar, spent: s.jar.spent + wish.price } });
          delivered = get().deliver(offer, { wished: true, price: wish.price });
        } else {
          set({ wishlist, temptLog: log, jar: { ...s.jar, saved: s.jar.saved + wish.price } });
        }
        const points = buy ? TEMPT_POINTS.buyAfterWait : TEMPT_POINTS.letGo;
        return { points, levels: get().addPoints(points), delivered };
      },

      /** A new to-do list. */
      setChores(list) {
        set((s) => {
          const clock = s.chores?.clock || 0;
          return { chores: { ...s.chores, list: list.map((t) => ({ ...t, due: clock + CHORE_RULES.dueSec })), round: (s.chores?.round || 0) + 1 } };
        });
      },
      /**
       * Play time passes for the to-dos (only while you're actually playing). Returns the
       * consequences of anything that just ran out: [{ id, line, points, spend, mess }].
       */
      tickChores(sec = 1) {
        const s = get();
        const c = { list: [], clock: 0, ...s.chores };
        const clock = (c.clock || 0) + sec;
        set({ chores: { ...c, clock } });
        return overdue(c.list, clock).map((t) => get().forgetChore(t.id)).filter(Boolean);
      },
      /** A to-do wasn't done in time: lose points, maybe pay for takeout, maybe leave a mess. */
      forgetChore(id) {
        const s = get();
        const c = s.chores;
        const t = c?.list.find((x) => x.id === id && !x.done && !x.forgot);
        const f = choreById[id]?.forgot;
        if (!t || !f) return null;
        const points = Math.min(CHORE_RULES.forgotPoints, s.availablePoints);
        const patch = {
          chores: { ...c, list: c.list.map((x) => (x.id === id ? { ...x, forgot: true } : x)), forgotten: (c.forgotten || 0) + 1 },
          availablePoints: s.availablePoints - points,
          jar: { ...s.jar, spent: (s.jar?.spent || 0) + (f.spend || 0) },
        };
        // the mess: the chore's own (a pizza box…) plus extra rubbish; some spreads to where you are
        const room = t.room || s.currentRoom;
        const pieces = [f.mess, ...Array.from({ length: CHORE_RULES.spreadPieces }, (_, i) => CHORE_RULES.spread[(Date.now() + i * 7 + id.length) % CHORE_RULES.spread.length])].filter(Boolean);
        let mess = 0;
        const drop = (roomId, assetId, n) => {
          const here = roomId === s.currentRoom;
          const data = here ? { placed: s.placed, clutter: patch.clutter || s.clutter } : (patch.roomData || s.roomData)?.[roomId];
          if (!data || data.clutter.length >= CLUTTER.maxPiecesInRoom) return;
          const spot = findClutterSpot(data.placed, data.clutter, keepClear(data.placed, roomId), Date.now() + n * 131, geomFor(roomId));
          if (!spot) return;
          const piece = { id: uid('mess'), assetId, spot, sourcePurchaseId: 'forgot', createdAt: Date.now() };
          if (here) patch.clutter = [...data.clutter, piece];
          else patch.roomData = { ...(patch.roomData || s.roomData), [roomId]: { ...data, clutter: [...data.clutter, piece] } };
          mess += 1;
        };
        pieces.forEach((assetId, n) => drop(n === pieces.length - 1 && room !== s.currentRoom ? s.currentRoom : room, assetId, n));
        set(patch);
        return { id, line: f.line, points, spend: f.spend || 0, mess, room, tempt: !!f.tempt };
      },
      /** Tick off a to-do. Returns { points, levels, allDone } or null. */
      completeChore(id) {
        const s = get();
        const c = s.chores || { list: [] };
        const was = c.list.find((t) => t.id === id && !t.done);
        if (!was) return null;
        const list = c.list.map((t) => (t.id === id ? { ...t, done: true } : t));
        const late = !!was.forgot;
        const allDone = list.every((t) => t.done) && !list.some((t) => t.forgot); // the bonus is for a clean sweep
        const points = (late ? CHORE_RULES.latePoints : CHORE_RULES.points) + (allDone ? CHORE_RULES.allDoneBonus : 0);
        set({ chores: { ...c, list, total: (c.total || 0) + 1 } });
        return { points, levels: get().addPoints(points), allDone, late, finished: listFinished(list) };
      },

      // ── Cleaning ───────────────────────────────────────
      cleanClutter(ids) {
        const s = get();
        const pieces = s.clutter.filter((c) => ids.includes(c.id) && !c.stuff); // things to sort aren't tidied away
        if (!pieces.length) return { ok: false, reason: 'nothing' };
        const cost = cleaningCost(pieces, { all: pieces.length > 1 && pieces.length === s.clutter.filter((c) => !c.stuff).length });
        if (cost > s.availablePoints) return { ok: false, reason: 'points', cost };
        const gone = new Set(pieces.map((c) => c.id));
        set({ availablePoints: s.availablePoints - cost, clutter: s.clutter.filter((c) => !gone.has(c.id)) });
        return { ok: true, cost, removed: pieces.length };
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
        set((s) => ({ lifetimePoints: s.lifetimePoints + n, availablePoints: s.availablePoints + n }));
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
      version: 6,
      storage: createJSONStorage(() => localStorage),
      // Older saves: v1 had one room; v2–v4 had 6 × 6 m rooms on a 1 m grid.
      // v5: rooms have their own sizes, furniture has free positions and angles.
      // Convert, then put away whatever no longer fits (it stays in the Catalogue),
      // add each visited room's basics where they fit, and re-home clutter.
      migrate(persisted, version) {
        if (!persisted) return persisted;
        // v6: the everyday game. Players who were already playing skip move-in day.
        const v6 = (st) => (version < 6 ? { ...st, moveIn: { status: 'skipped', introSeen: true, sorted: {} } } : st);
        if (version >= 5) return v6(persisted);
        let state = version < 2 ? { ...persisted, currentRoom: START_ROOM, roomData: {} } : persisted;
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
        return v6({ ...state, currentRoom: state.currentRoom || START_ROOM, placed: here.placed, clutter: here.clutter, roomData, doorwayNotice: (state.doorwayNotice || 0) + removed });
      },
    },
  ),
);

// the current room's size follows the saved room
activateRoom(useGame.getState().currentRoom || START_ROOM);

// test hook (screenshots / browser checks), like window.__mimoActor
if (typeof window !== 'undefined') window.__mimoGame = useGame;
