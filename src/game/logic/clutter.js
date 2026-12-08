// Clutter generation and placement. Pure functions.
import { CLUTTER } from '../../config/progression.js';
import { ROOM, CLUTTER_SPACING } from '../../config/room.js';
import { clutterById } from '../../config/assets.js';
import { floorBoxes } from './placement.js';
import { distanceTo } from './shapes.js';

export function conditionFor(count, tiers = CLUTTER.tiers) {
  let t = tiers[0];
  for (const tier of tiers) if (count >= tier.min) t = tier;
  return t;
}

// small deterministic PRNG so the same seed gives the same mess
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Pick clutter assets for excess items.
 * excessItems = [{ category }]. Returns asset ids.
 */
export function pickClutter(excessItems, seed, rules = CLUTTER) {
  const r = rng(seed);
  const out = [];
  for (const item of excessItems) {
    const pool = rules.pools[item.category] || rules.pools.other;
    for (let i = 0; i < rules.piecesPerExcessItem; i++) {
      if (out.length >= rules.maxPiecesPerReceipt) return out;
      const valid = pool.filter((id) => clutterById[id]);
      out.push(valid[Math.floor(r() * valid.length)]);
    }
  }
  return out;
}

/**
 * Find a free spot for a new piece of clutter, in plan coords (metres from the
 * room's back-left corner). Avoids furniture (real shapes), the doorways and
 * `avoid` (points where the character and pet stand, and extra boxes), and keeps
 * apart from other clutter. Returns { x, z, rotY }, or null if the room is full.
 * avoid = { points: [[x, z]], rects: [obb] } (plan coords)
 */
export function findClutterSpot(placed, existingClutter, avoid = {}, seed = 1, room = ROOM) {
  const boxes = floorBoxes(placed).map((b) => b.obb);
  const rects = [...boxes, ...(avoid.rects || [])];
  const points = avoid.points || [];
  const used = existingClutter.filter((c) => c.spot).map((c) => [c.spot.x, c.spot.z]);
  const m = CLUTTER_SPACING.wall;
  const ok = ([x, z]) => x >= m && z >= m && x <= room.cols - m && z <= room.rows - m
    && rects.every((o) => distanceTo(o, [x, z]) > CLUTTER_SPACING.furniture)
    && points.every((q) => Math.hypot(q[0] - x, q[1] - z) > 0.55)
    && used.every((u) => Math.hypot(u[0] - x, u[1] - z) > CLUTTER_SPACING.other);
  // candidate spots every 0.5 m (jittered), in a shuffled but repeatable order
  const r = rng(seed);
  const cands = [];
  for (let x = 0.5; x < room.cols; x += 0.5) for (let z = 0.5; z < room.rows; z += 0.5) cands.push([x + (r() - 0.5) * 0.2, z + (r() - 0.5) * 0.2, r()]);
  cands.sort((a, b) => a[2] - b[2]);
  const spot = cands.find(ok);
  if (!spot) return null;
  return { x: Math.round(spot[0] * 100) / 100, z: Math.round(spot[1] * 100) / 100, rotY: r() * Math.PI * 2 };
}

/** After furniture moves, re-home any clutter now under furniture or out of the room. */
export function relocateCovered(placed, clutter, avoid = {}, room = ROOM) {
  const boxes = [...floorBoxes(placed).map((b) => b.obb), ...(avoid.rects || [])];
  let current = clutter;
  let changed = false;
  for (const c of clutter) {
    if (!c.spot) continue;
    const p = [c.spot.x, c.spot.z];
    const covered = boxes.some((o) => distanceTo(o, p) < 0.05) || p[0] > room.cols || p[1] > room.rows;
    if (!covered) continue;
    const others = current.filter((o) => o.id !== c.id);
    const spot = findClutterSpot(placed, others, avoid, hashString(c.id + 'move'), room);
    current = current.map((o) => (o.id === c.id ? { ...o, spot } : o));
    changed = true;
  }
  return changed ? current : clutter;
}
