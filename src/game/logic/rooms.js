// Rooms and the house: which rooms are open, each room's size, where its doors
// (and the open kitchen's bar) are from the house plan, and when the character
// walks through one. Pure functions. "Plan" coords = metres from a room's
// back-left corner; "world" coords = the current room centred on the origin.
import { ROOM } from '../../config/room.js';
import { ROOMS, HOUSE, DOOR, OPEN_PLAN, roomById } from '../../config/rooms.js';
import { MOVE } from './movement.js';
import { resolvePlacement, dependents } from './placement.js';
import { rectObb } from './shapes.js';

export const isRoomUnlocked = (roomId, level) => (roomById[roomId]?.level ?? Infinity) <= level;
export const roomsUnlockedAt = (level) => ROOMS.filter((r) => r.level <= level);

/** A room's size: { cols, rows, wallHeight } (metres). */
export function geomFor(roomId) {
  const [cols, rows] = roomById[roomId]?.size || [6, 6];
  return { cols, rows, wallHeight: ROOM.wallHeight };
}

/** Make `roomId` the current room (ROOM.cols / rows follow it). */
export function activateRoom(roomId) {
  const g = geomFor(roomId);
  ROOM.cols = g.cols;
  ROOM.rows = g.rows;
}

/** A room's rectangle in the house: { x0, z0, x1, z1 } in metres. */
export function houseRect(roomId) {
  const [x, z] = HOUSE.plan[roomId];
  const { cols, rows } = geomFor(roomId);
  return { x0: x, z0: z, x1: x + cols, z1: z + rows };
}

/** Which wall of room A touches room B, and over which stretch (house coords). */
export function sharedWall(a, b) {
  const A = houseRect(a);
  const B = houseRect(b);
  const zo = [Math.max(A.z0, B.z0), Math.min(A.z1, B.z1)];
  const xo = [Math.max(A.x0, B.x0), Math.min(A.x1, B.x1)];
  if (A.x1 === B.x0 && zo[1] > zo[0]) return { wall: 'right', span: zo, axis: 'z' };
  if (A.x0 === B.x1 && zo[1] > zo[0]) return { wall: 'left', span: zo, axis: 'z' };
  if (A.z1 === B.z0 && xo[1] > xo[0]) return { wall: 'front', span: xo, axis: 'x' };
  if (A.z0 === B.z1 && xo[1] > xo[0]) return { wall: 'back', span: xo, axis: 'x' };
  return null;
}
export const wallToward = (a, b) => sharedWall(a, b)?.wall || null;

/** Rooms that share a door (or an opening) with `roomId`. */
export const neighbours = (roomId) => HOUSE.doors.filter((d) => d.rooms.includes(roomId)).map((d) => d.rooms.find((r) => r !== roomId));

const INWARD = { back: [0, 1], front: [0, -1], left: [1, 0], right: [-1, 0] };

/**
 * The ways out of a room: [{ to, wall, along, x, z, facing, open? }].
 * along = metres from the wall's start (back/front: from the left; left/right: from the back).
 * x, z = world position of the doorway's centre on the wall; facing = the way into the room.
 * open = { from, to } (along) for an open-plan bar, with the walk-through gap at `along`.
 */
export function doorsFor(roomId) {
  const R = houseRect(roomId);
  const { cols, rows } = geomFor(roomId);
  return HOUSE.doors
    .filter((d) => d.rooms.includes(roomId))
    .map((d) => {
      const to = d.rooms.find((r) => r !== roomId);
      const sw = sharedWall(roomId, to);
      if (!sw) throw new Error(`House plan: ${roomId} and ${to} share a door but don’t touch`);
      const base = sw.axis === 'x' ? R.x0 : R.z0;
      const along = d.at - base;
      const [nx, nz] = INWARD[sw.wall];
      const x = sw.wall === 'left' ? -cols / 2 : sw.wall === 'right' ? cols / 2 : along - cols / 2;
      const z = sw.wall === 'back' ? -rows / 2 : sw.wall === 'front' ? rows / 2 : along - rows / 2;
      const door = { to, wall: sw.wall, along, x, z, facing: Math.atan2(nx, nz) };
      if (d.open) door.open = { from: d.open.from - base, to: d.open.to - base };
      return door;
    });
}

/**
 * What placement must leave free in a room (plan coords):
 * rects = floor in front of each door (and along a bar); walls = wall stretches you can't hang on.
 */
export function doorwaysFor(roomId) {
  const { cols, rows } = geomFor(roomId);
  const rects = [];
  const walls = [];
  const halfW = DOOR.clearWidth / 2;
  const strip = (wall, a0, a1, depth) => {
    if (wall === 'back') return rectObb(a0, 0, a1, depth);
    if (wall === 'front') return rectObb(a0, rows - depth, a1, rows);
    if (wall === 'left') return rectObb(0, a0, depth, a1);
    return rectObb(cols - depth, a0, cols, a1);
  };
  for (const d of doorsFor(roomId)) {
    rects.push(strip(d.wall, d.along - halfW, d.along + halfW, DOOR.clearDepth));
    walls.push({ wall: d.wall, from: d.along - halfW, to: d.along + halfW });
    if (d.open) {
      rects.push(strip(d.wall, d.open.from, d.open.to, OPEN_PLAN.barDepth / 2 + 0.02));
      walls.push({ wall: d.wall, from: d.open.from, to: d.open.to });
    }
  }
  // nothing hangs over a window either
  for (const w of roomById[roomId]?.windows || []) walls.push({ wall: w.wall, from: w.along - w.width / 2 - 0.08, to: w.along + w.width / 2 + 0.08, kind: 'window' });
  return { rects, walls };
}

/** Extra things to bump into in a room (world): the half of a breakfast bar on this side. */
export function roomObstacles(roomId) {
  const { cols, rows } = geomFor(roomId);
  const out = [];
  const t = OPEN_PLAN.barDepth / 2;
  for (const d of doorsFor(roomId)) {
    if (!d.open) continue;
    const [a0, a1] = [d.open.from, d.open.to];
    const r = d.wall === 'left' ? rectObb(0, a0, t, a1) : d.wall === 'right' ? rectObb(cols - t, a0, cols, a1) : d.wall === 'back' ? rectObb(a0, 0, a1, t) : rectObb(a0, rows - t, a1, rows);
    out.push({ ...r, c: [r.c[0] - cols / 2, r.c[1] - rows / 2] });
  }
  return out;
}

/** The door whose threshold the character is standing in (world coords), or null. */
export function doorAt(roomId, [x, z]) {
  for (const d of doorsFor(roomId)) {
    const [nx, nz] = INWARD[d.wall];
    const depth = (x - d.x) * nx + (z - d.z) * nz;
    const side = Math.abs(nx ? z - d.z : x - d.x);
    if (depth < DOOR.triggerDepth && side < DOOR.triggerHalfWidth) return d;
  }
  return null;
}

const inward = (d, depth) => { const [nx, nz] = INWARD[d.wall]; return [d.x + nx * depth, d.z + nz * depth]; };
export const doorApproachPoint = (d) => inward(d, (MOVE.radius + DOOR.triggerDepth) / 2);
export const arrivalFor = (d) => ({ pos: inward(d, DOOR.arriveDepth), facing: d.facing });
export const entryDoor = (to, from) => doorsFor(to).find((d) => d.to === from) || doorsFor(to)[0];

/**
 * Keep only what still fits a room (after a size change or new doors): anything
 * that's now outside, over a doorway, or overlapping is put away with its decor.
 * Returns { placed, removed }.
 */
export function fitToRoom(placed, roomId) {
  const room = geomFor(roomId);
  const doorways = doorwaysFor(roomId);
  const kept = [];
  const gone = new Set();
  // walls and rugs first, then floor items, then decor on top (so hosts are known)
  const order = { wall: 0, rug: 1, floor: 2, surface: 3 };
  for (const p of [...placed].sort((a, b) => order[a.layer] - order[b.layer])) {
    if (p.layer === 'surface') {
      if (gone.has(p.surfaceOf) || !kept.some((h) => h.uid === p.surfaceOf)) { gone.add(p.uid); continue; }
      kept.push(p);
      continue;
    }
    const r = resolvePlacement(kept, p.itemId, { pos: p.pos, deg: p.deg, wall: p.wall, along: p.along, doorways }, room);
    if (r.valid) kept.push(p);
    else { gone.add(p.uid); dependents(placed, p.uid).forEach((d) => gone.add(d.uid)); }
  }
  const keepIds = new Set(kept.map((p) => p.uid));
  return { placed: placed.filter((p) => keepIds.has(p.uid)), removed: placed.filter((p) => !keepIds.has(p.uid)) };
}
