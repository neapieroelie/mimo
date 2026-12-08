// Using furniture: lamps on/off, the TV, sitting, bouncing on the bed…
// (what each item does: src/config/interactions.js; how it looks: ItemFx.jsx)
import { create } from 'zustand';
import { useMusic } from '../audio/music.js';
import { sfx } from '../audio/engine.js';
import { persist, createJSONStorage } from 'zustand/middleware';
import { useGame } from '../game/store.js';
import { useUI } from '../ui/uiStore.js';
import { ROOM } from '../config/room.js';
import { interactionFor, REACH } from '../config/interactions.js';
import { roomObstacles, doorAt } from '../game/logic/rooms.js';
import { blockedSet, findPath, isFree } from '../game/logic/movement.js';
import { distanceTo, itemShape } from '../game/logic/shapes.js';
import { placedObb } from '../game/logic/placement.js';
import { placementTransform } from './transforms.js';
import { actor, walkTo } from './actorState.js';
import { usedItem, finishChore } from '../game/choreEvents.js';
import { choreById } from '../game/logic/chores.js';

/** On/off states and TV channels (kept on this device), plus the latest one-off moments. */
export const useProps = create(
  persist(
    (set, get) => ({
      toggled: {}, // uid → on?
      channel: {}, // uid → channel number
      pulses: {}, // uid → performance.now() of the last splash / flush / …
      sparkles: {}, // uid → performance.now() of the last chore done there (a little shine)
      setOn: (uid, on) => set({ toggled: { ...get().toggled, [uid]: on } }),
      nextChannel: (uid) => set({ channel: { ...get().channel, [uid]: ((get().channel[uid] || 0) + 1) % CHANNELS } }),
      pulse: (uid) => set({ pulses: { ...get().pulses, [uid]: performance.now() } }),
      sparkle: (uid) => set({ sparkles: { ...get().sparkles, [uid]: performance.now() } }),
    }),
    { name: 'mimo-props-v1', storage: createJSONStorage(() => localStorage), partialize: (s) => ({ toggled: s.toggled, channel: s.channel }) },
  ),
);
export const CHANNELS = 3;

/** Is this item switched on? (lamps start on, the TV starts off) */
export function isOn(uid, itemId, toggled = useProps.getState().toggled) {
  const def = interactionFor(itemId);
  if (!def || def.kind !== 'toggle') return false;
  if (def.fx === 'music') return useMusic.getState().playing; // the record player follows the music
  return toggled[uid] ?? !!def.default;
}

/** A point in an item's own space → world [x, y, z]. */
export function itemToWorld(p, placed, [lx, ly, lz]) {
  const t = placementTransform(p, placed);
  const c = Math.cos(t.rotY);
  const s = Math.sin(t.rotY);
  return [t.position[0] + lx * c + lz * s, t.position[1] + ly, t.position[2] - lx * s + lz * c];
}

const blockedNow = () => {
  const g = useGame.getState();
  return blockedSet(g.placed, ROOM, roomObstacles(g.currentRoom));
};

/** How far the character is from an item (its footprint, or its spot on the wall). */
function distanceToItem(p, placed, at = actor.pos) {
  const obb = placedObb(p, placed);
  if (obb) {
    // OBBs are in plan coordinates; the actor is in world coordinates
    return distanceTo(obb, [at[0] + ROOM.cols / 2, at[1] + ROOM.rows / 2]);
  }
  const [x, , z] = itemToWorld(p, placed, [0, 0, 0]);
  return Math.hypot(at[0] - x, at[1] - z);
}

/** The nearest thing you could use from where you stand (for E and the hint), or null. */
export function nearestUsable(placed = useGame.getState().placed) {
  let best = null;
  for (const p of placed) {
    if (!interactionFor(p.itemId)) continue;
    const d = distanceToItem(p, placed);
    if (d <= REACH - 0.35 && (!best || d < best.d)) best = { p, d };
  }
  return best?.p || null;
}

/** Free spots to stand around a point, best first (front first, then closest to you). */
function standSpots([cx, cz], radii, frontYaw, blocked) {
  const out = [];
  for (const r of radii) {
    for (let i = 0; i < 16; i++) {
      const a = frontYaw + (i / 16) * Math.PI * 2;
      const pt = [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
      if (!isFree(pt[0], pt[1], blocked)) continue;
      if (doorAt(useGame.getState().currentRoom, pt)) continue; // standing there would walk you through the door
      const off = Math.abs(((i + 8) % 16) - 8) / 8; // 0 = right in front, 1 = behind
      out.push({ pt, score: off * 1.2 + Math.hypot(pt[0] - actor.pos[0], pt[1] - actor.pos[1]) * 0.35 + r * 0.2 });
    }
  }
  return out.sort((a, b) => a.score - b.score).map((s) => s.pt);
}

/** Spots just outside an item's real footprint (front first), in its own frame → world. */
function frontSpots(p, placed, blocked) {
  const sh = itemShape(p.itemId);
  const wall = p.layer === 'wall';
  const hw = wall ? 0.3 : sh.w / 2;
  const hd = wall ? 0 : sh.d / 2;
  const [ox, oz] = wall ? [0, 0] : [sh.ox, sh.oz];
  const out = [];
  for (const pad of [0.34, 0.55, 0.8]) {
    const cands = [
      [ox, oz + hd + pad, 0], [ox - hw * 0.6, oz + hd + pad, 0.3], [ox + hw * 0.6, oz + hd + pad, 0.3],
      [ox - hw - pad, oz, 0.9], [ox + hw + pad, oz, 0.9], [ox, oz - hd - pad, 1.6],
    ];
    for (const [lx, lz, penalty] of cands) {
      if (wall && penalty > 0.5) continue;
      const [x, , z] = itemToWorld(p, placed, [lx, 0, lz]);
      if (!isFree(x, z, blocked) || doorAt(useGame.getState().currentRoom, [x, z])) continue;
      out.push({ pt: [x, z], score: penalty + pad + Math.hypot(x - actor.pos[0], z - actor.pos[1]) * 0.15 });
    }
  }
  return out.sort((a, b) => a.score - b.score).map((o) => o.pt);
}

const facePoint = ([x, z]) => { actor.facing = Math.atan2(x - actor.pos[0], z - actor.pos[1]); };

/**
 * Use a placed item: walk over, then do its thing.
 * action: 'channel' changes the TV channel (no walking).
 */
export function interact(uid, { action } = {}) {
  const g = useGame.getState();
  const p = g.placed.find((x) => x.uid === uid);
  const def = p && interactionFor(p.itemId);
  if (!def || actor.travelling) return;
  if (action === 'channel') { useProps.getState().nextChannel(uid); return; }

  const blocked = blockedNow();
  const t = placementTransform(p, g.placed);
  const yaw = t.rotY;
  const centre = itemToWorld(p, g.placed, [0, 0, 0]);
  const centreXZ = [centre[0], centre[2]];

  // bounce / sit: a seat spot on the item, and a free spot beside it to hop from
  if (def.kind === 'bounce' || def.kind === 'sit') {
    // already sitting here: stand up instead
    if (actor.script?.uid === uid && actor.script.stage === 'sitting') { stopScript(); return; }
    if (actor.script) return; // mid-hop
    const spots = def.kind === 'bounce' ? [def.spot] : def.seats;
    const seat = spots
      .map(([x, z]) => itemToWorld(p, g.placed, [x, 0, z]))
      .sort((a, b) => Math.hypot(a[0] - actor.pos[0], a[2] - actor.pos[1]) - Math.hypot(b[0] - actor.pos[0], b[2] - actor.pos[1]))[0];
    const seatXZ = [seat[0], seat[2]];
    const stand = standSpots(seatXZ, def.kind === 'sit' ? [0.5, 0.65, 0.8] : [0.62, 0.8, 1.0], yaw, blocked)[0];
    if (!stand) { useUI.getState().toast('There’s no room to get to it'); return; }
    const script = { kind: def.kind, uid, seat: seatXZ, top: def.top, from: stand, face: yaw, stage: 'on', t: 0 };
    goThen(stand, () => { actor.script = { ...script, from: [...actor.pos] }; }, blocked);
    return;
  }

  // toggles and moments: get within reach, face it, do it
  const doIt = () => {
    facePoint(centreXZ);
    if (def.fx === 'music') {
      const m = useMusic.getState();
      if (!m.playing && m.source !== 'spotify' && !m.tracks().length) { useUI.getState().openPanel('music'); return; }
      sfx('click');
      const wasPlaying = m.playing;
      m.toggle();
      usedItem(p.itemId, !wasPlaying);
      return;
    }
    if (def.kind === 'toggle') {
      const on = !isOn(uid, p.itemId);
      useProps.getState().setOn(uid, on);
      sfx('click');
      usedItem(p.itemId, on);
    } else {
      useProps.getState().pulse(uid);
      usedItem(p.itemId, true);
    }
  };
  if (distanceToItem(p, g.placed) <= REACH - 0.35) { doIt(); return; }
  const stand = frontSpots(p, g.placed, blocked)[0] || standSpots(centreXZ, [0.6, 0.9, 1.2], yaw, blocked)[0];
  if (!stand) { doIt(); return; }
  goThen(stand, doIt, blocked);
}

/**
 * Do a to-do at an item (make the bed, wash the dishes…): walk over, face it, do it.
 * Works for any piece, even ones with no action of their own (a desk, a wardrobe).
 */
export function doChoreAt(uid, choreId) {
  const g = useGame.getState();
  const p = g.placed.find((x) => x.uid === uid);
  const chore = choreById[choreId];
  if (!p || !chore || actor.travelling) return;
  const blocked = blockedNow();
  const centre = itemToWorld(p, g.placed, [0, 0, 0]);
  const centreXZ = [centre[0], centre[2]];
  const yaw = placementTransform(p, g.placed).rotY;
  const doIt = () => {
    facePoint(centreXZ);
    const def = interactionFor(p.itemId);
    if (chore.fx === 'tap' && def?.fx === 'tap') useProps.getState().pulse(uid); // the tap runs
    else sfx('whoosh');
    setTimeout(() => { useProps.getState().sparkle(uid); finishChore(choreId); }, chore.fx === 'tap' ? 1400 : 350);
  };
  if (distanceToItem(p, g.placed) <= REACH - 0.35) { doIt(); return; }
  const stand = frontSpots(p, g.placed, blocked)[0] || standSpots(centreXZ, [0.6, 0.9, 1.2], yaw, blocked)[0];
  if (!stand) { doIt(); return; }
  goThen(stand, doIt, blocked);
}

/** Feed or cuddle the capybara (it's always right beside you). */
export function petCapybara(choreId) {
  stopScript();
  if (actor.petPos) facePoint(actor.petPos);
  actor.petTreat = { at: performance.now(), feed: choreId === 'feed_capy' };
  sfx(choreId === 'feed_capy' ? 'plop' : 'hug');
  if (choreId) setTimeout(() => finishChore(choreId), 700);
}

function goThen(stand, then, blocked) {
  stopScript();
  if (Math.hypot(stand[0] - actor.pos[0], stand[1] - actor.pos[1]) < 0.08) { then(); return; }
  const path = findPath(actor.pos, stand, blocked);
  if (!path) { then(); return; }
  walkTo(path, stand);
  actor.onArrive = then;
}

/** Get off the bed / stand up (keeps the character where it is if nothing is going on). */
export function stopScript() {
  if (actor.script && actor.script.stage !== 'off') { actor.script.stage = 'off'; actor.script.t = 0; }
}

// for automated browser checks (like window.__mimoActor)
if (typeof window !== 'undefined') window.__mimoInteract = interact;
