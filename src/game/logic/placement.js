// Placement rules on real item shapes. Pure functions over the list of placed items.
//
// Positions are "plan" coordinates: metres from the room's back-left corner
// (x → right, z → front), snapped to SNAP. Items can turn to any angle (TURN_STEP).
//
// A placed item is one of:
//   floor / rug : { uid, itemId, layer: 'floor' | 'rug', pos: [x, z], deg }
//   surface     : { uid, itemId, layer: 'surface', surfaceOf: hostUid, local: [x, z], deg }
//                 (local position and turn are relative to the host, so decor rides along)
//   wall        : { uid, itemId, layer: 'wall', wall: 'back' | 'left', along }
//                 (along = metres from the wall's start to the item's centre)
//
// Collisions use each item's measured footprint (src/config/itemBounds.js), so a
// 45 cm chair takes 45 cm, not a 1 m cell. Chairs (`seat`) may tuck under tables
// and desks (`tuck`).
import { ROOM } from '../../config/room.js';
import { furnitureById } from '../../config/assets.js';
import { itemShape, itemObb, turn, unturn, normDeg, overlaps, contains, inside, extent } from './shapes.js';

export const SNAP = 0.25;          // floor grid, m
export const DECOR_SNAP = 0.05;    // decor on table tops
export const TURN_STEP = 15;       // fine turn, degrees (Q / E)
export const TURN_BIG = 45;        // rotate button / R
const WALL_SNAP = 0.3;             // within this of a wall → flush against it
const SEAT_SNAP = 0.45;            // within this of a seat spot at a table → snap into it
const TUCK = 0.22;                 // how far a chair slides under a table, m
const NO_DOORS = { rects: [], walls: [] };

const round = (v, step) => Math.round(v / step) * step;
const fix = (v) => Math.round(v * 1000) / 1000;

/** Where a surface item sits in the room: { pos, deg } in plan coords. */
export function worldOf(p, placed) {
  if (p.layer !== 'surface') return { pos: p.pos, deg: p.deg || 0 };
  const host = placed.find((h) => h.uid === p.surfaceOf);
  if (!host) return { pos: [0, 0], deg: 0 };
  const [lx, lz] = turn(p.local, host.deg || 0);
  return { pos: [host.pos[0] + lx, host.pos[1] + lz], deg: (host.deg || 0) + (p.deg || 0) };
}

/** The box a placed floor / rug / surface item covers (null for wall items). */
export function placedObb(p, placed) {
  if (p.layer === 'wall') return null;
  const { pos, deg } = worldOf(p, placed);
  return itemObb(p.itemId, pos, deg);
}

/** Floor-standing things that collide: [{ p, item, obb }]. */
export function floorBoxes(placed, ignoreUid = null) {
  return placed
    .filter((p) => p.layer === 'floor' && p.uid !== ignoreUid && furnitureById[p.itemId])
    .map((p) => ({ p, item: furnitureById[p.itemId], obb: itemObb(p.itemId, p.pos, p.deg || 0) }));
}

/** A chair may slide partly under a table or desk (not right through it). */
function tucked(aItem, aObb, bItem, bObb) {
  const [seat, seatObb, table, tableObb] = aItem.seat && bItem.tuck ? [aItem, aObb, bItem, bObb] : bItem.seat && aItem.tuck ? [bItem, bObb, aItem, aObb] : [];
  if (!seat) return false;
  // fine as long as the middle of the chair is still outside the table
  return !contains(tableObb, seatObb.c, 0.04);
}

/** The surface item under a point (a table top for decor), or null. */
export function hostAt(placed, point, ignoreUid = null) {
  const hosts = floorBoxes(placed, ignoreUid).filter((b) => b.item.surface && contains(b.obb, point));
  hosts.sort((a, b) => a.obb.hw * a.obb.hd - b.obb.hw * b.obb.hd);
  return hosts[0]?.p || null;
}

const decorRadius = (itemId) => { const s = itemShape(itemId); return Math.max(s.w, s.d) / 2; };

/**
 * Is this placement allowed? Returns { valid, reason, placement }.
 * `pos` (plan coords) and `deg` for floor items and decor; `wall` + `along` for wall items.
 * `doorways` = the room's { rects, walls } from rooms.js → doorwaysFor(): floor in front of
 * doors stays clear, and nothing hangs over a door or an opening.
 */
export function resolvePlacement(placed, itemId, { pos, deg = 0, wall = null, along = null, ignoreUid = null, doorways = NO_DOORS }, room = ROOM) {
  const item = furnitureById[itemId];
  if (!item) return { valid: false, reason: 'Unknown item' };
  deg = normDeg(deg);

  if (item.kind === 'wall') {
    if (!wall || along == null) return { valid: false, reason: 'Point at a wall to hang this' };
    const len = wall === 'back' ? room.cols : room.rows;
    const half = itemShape(itemId).w / 2;
    const placement = { itemId, layer: 'wall', wall, along: fix(along) };
    if (along - half < 0.02 || along + half > len - 0.02) return { valid: false, reason: 'Outside the wall', placement };
    const door = (doorways.walls || []).find((s) => s.wall === wall && along + half > s.from && along - half < s.to);
    if (door) return { valid: false, reason: door.kind === 'window' ? 'There’s a window here' : 'There’s a door here', placement };
    const taken = placed.some((p) => p.uid !== ignoreUid && p.layer === 'wall' && p.wall === wall && Math.abs(p.along - along) < half + itemShape(p.itemId).w / 2 - 0.02);
    return { valid: !taken, reason: taken ? 'Something already hangs here' : null, placement };
  }

  const obb = itemObb(itemId, pos, deg);
  const floorPlacement = { itemId, layer: item.kind === 'rug' ? 'rug' : 'floor', pos: [fix(pos[0]), fix(pos[1])], deg };

  if (item.kind === 'decor') {
    const host = hostAt(placed, pos, ignoreUid);
    if (host) {
      const hostItem = furnitureById[host.itemId];
      const local = unturn([pos[0] - host.pos[0], pos[1] - host.pos[1]], host.deg || 0);
      const placement = { itemId, layer: 'surface', surfaceOf: host.uid, local: [fix(local[0]), fix(local[1])], deg: normDeg(deg - (host.deg || 0)) };
      const r = decorRadius(itemId);
      if (!contains(itemObb(host.itemId, host.pos, host.deg || 0), pos, Math.min(r, 0.08))) return { valid: false, reason: `Too close to the edge of the ${hostItem.name}`, placement };
      const crowded = placed.some((p) => p.uid !== ignoreUid && p.layer === 'surface' && p.surfaceOf === host.uid && (() => {
        const w = worldOf(p, placed).pos;
        return Math.hypot(w[0] - pos[0], w[1] - pos[1]) < (r + decorRadius(p.itemId)) * 0.8;
      })());
      return { valid: !crowded, reason: crowded ? 'That spot is taken' : null, placement };
    }
  }

  if (!inside(obb, room.cols, room.rows)) return { valid: false, reason: 'Outside the room', placement: floorPlacement };

  if (item.kind === 'rug') {
    const clash = placed.some((p) => p.uid !== ignoreUid && p.layer === 'rug' && overlaps(obb, itemObb(p.itemId, p.pos, p.deg || 0)));
    return { valid: !clash, reason: clash ? 'Rugs can’t overlap' : null, placement: floorPlacement };
  }

  if ((doorways.rects || []).some((r) => overlaps(obb, r))) return { valid: false, reason: 'Keep the doorway clear', placement: floorPlacement };

  const clash = floorBoxes(placed, ignoreUid).find((b) => overlaps(obb, b.obb) && !tucked(item, obb, b.item, b.obb));
  return {
    valid: !clash,
    reason: clash ? `Overlaps the ${clash.item.name}` : null,
    placement: floorPlacement,
  };
}

/** Spots around tables and desks where a chair fits, facing the table: [{ pos, deg }]. */
export function seatSpots(placed, seatId, ignoreUid = null) {
  const seat = itemShape(seatId);
  const out = [];
  for (const b of floorBoxes(placed, ignoreUid)) {
    if (!b.item.tuck) continue;
    const o = b.obb;
    const sides = b.item.round
      ? Array.from({ length: 8 }, (_, i) => ({ n: turn([0, 1], o.deg + i * 45), reach: Math.max(o.hw, o.hd), along: null, len: 0 }))
      : [[0, 1, o.hd, o.hw], [0, -1, o.hd, o.hw], [1, 0, o.hw, o.hd], [-1, 0, o.hw, o.hd]].map(([a, c, reach, half]) => ({
        n: turn([a, c], o.deg), reach, along: turn([c, a], o.deg), len: half * 2,
      }));
    for (const s of sides) {
      const offsets = s.len >= 1.3 ? [-s.len / 4, s.len / 4] : [0];
      for (const off of offsets) {
        const d = s.reach + seat.d / 2 - TUCK;
        const cx = o.c[0] + s.n[0] * d + (s.along ? s.along[0] * off : 0);
        const cz = o.c[1] + s.n[1] * d + (s.along ? s.along[1] * off : 0);
        const deg = normDeg((Math.atan2(-s.n[0], -s.n[1]) * 180) / Math.PI);
        const [ox, oz] = turn([seat.ox, seat.oz], deg);
        out.push({ pos: [fix(cx - ox), fix(cz - oz)], deg });
      }
    }
  }
  return out;
}

/**
 * Turn a raw pointer position into a tidy one: on the 25 cm grid, flush against a
 * nearby wall (when square to it), and for chairs, into the nearest free spot at
 * a table. Returns { pos, deg }.
 */
export function snapPlacement(placed, itemId, { pos, deg = 0, ignoreUid = null, doorways = NO_DOORS }, room = ROOM) {
  const item = furnitureById[itemId];
  if (!item) return { pos, deg };
  if (item.kind === 'decor' && hostAt(placed, pos, ignoreUid)) return { pos: [round(pos[0], DECOR_SNAP), round(pos[1], DECOR_SNAP)], deg };

  if (item.seat) {
    const near = seatSpots(placed, itemId, ignoreUid)
      .map((s) => ({ ...s, dist: Math.hypot(s.pos[0] - pos[0], s.pos[1] - pos[1]) }))
      .filter((s) => s.dist < SEAT_SNAP)
      .sort((a, b) => a.dist - b.dist)
      .find((s) => resolvePlacement(placed, itemId, { pos: s.pos, deg: s.deg, ignoreUid, doorways }, room).valid);
    if (near) return { pos: near.pos, deg: near.deg };
  }

  let p = [round(pos[0], SNAP), round(pos[1], SNAP)];
  if (normDeg(deg) % 90 === 0) {
    const e = extent(itemObb(itemId, p, deg));
    if (e.x0 < WALL_SNAP) p[0] -= e.x0;
    else if (room.cols - e.x1 < WALL_SNAP) p[0] += room.cols - e.x1;
    if (e.z0 < WALL_SNAP) p[1] -= e.z0;
    else if (room.rows - e.z1 < WALL_SNAP) p[1] += room.rows - e.z1;
  }
  return { pos: [fix(p[0]), fix(p[1])], deg };
}

/** Snap a wall item along its wall. */
export const snapAlong = (along) => fix(round(along, SNAP / 2));

/** Decor riding on a surface item moves, turns and is put away with it. */
export function dependents(placed, uid) {
  return placed.filter((p) => p.surfaceOf === uid);
}

/** Old 1 m-cell placement (cell + quarter turns) → origin position + degrees. */
export function fromCell(itemId, cell, quarter = 0) {
  const f = furnitureById[itemId]?.footprint || [1, 1];
  const [w, d] = quarter % 2 === 0 ? f : [f[1], f[0]];
  return { pos: [cell[0] + w / 2, cell[1] + d / 2], deg: (quarter % 4) * 90 };
}

/** Plan position → world (the room is centred on the origin). */
export const toWorld = ([x, z], room = ROOM) => [x - room.cols / 2, z - room.rows / 2];
export const toPlan = ([x, z], room = ROOM) => [x + room.cols / 2, z + room.rows / 2];
