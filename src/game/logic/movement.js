// Character movement rules: collision with furniture (real shapes) and walls, and
// path-finding for tap-to-walk. Pure functions, world coords in metres.
import { ROOM } from '../../config/room.js';
import { floorBoxes } from './placement.js';
import { distanceTo } from './shapes.js';

export const MOVE = {
  /** walking speed, m/s */
  speed: 1.6,
  /** keep this far from walls and furniture, m */
  radius: 0.22,
  /** jump: initial upward speed (m/s) and gravity (m/s²) → ~0.45 m high */
  jumpSpeed: 3.4,
  gravity: 13,
};

/**
 * What the character bumps into: floor furniture and floor decor, as boxes in
 * WORLD coordinates (the room centred on the origin). Rugs and table-top decor
 * don't block. Pass `extra` boxes (world) for things like a breakfast bar.
 */
export function blockedSet(placed, room = ROOM, extra = []) {
  const boxes = floorBoxes(placed).map(({ obb }) => ({ ...obb, c: [obb.c[0] - room.cols / 2, obb.c[1] - room.rows / 2] }));
  return [...boxes, ...extra];
}

/** Can a body of MOVE.radius stand at (x, z)? (world coords) */
export function isFree(x, z, blocked, room = ROOM, radius = MOVE.radius) {
  const hx = room.cols / 2 - radius;
  const hz = room.rows / 2 - radius;
  if (x < -hx - 1e-6 || x > hx + 1e-6 || z < -hz - 1e-6 || z > hz + 1e-6) return false;
  for (const o of blocked) if (distanceTo(o, [x, z]) < radius - 1e-6) return false;
  return true;
}

/** Move by (dx, dz), sliding along walls/furniture. Returns the new [x, z]. */
export function moveWithCollision([x, z], dx, dz, blocked, room = ROOM) {
  if (isFree(x + dx, z + dz, blocked, room)) return [x + dx, z + dz];
  if (dx && isFree(x + dx, z, blocked, room)) return [x + dx, z];
  if (dz && isFree(x, z + dz, blocked, room)) return [x, z + dz];
  return [x, z];
}

/** Keep a tapped point far enough from the walls for the body to stand there. */
export function clampToRoom([x, z], room = ROOM, radius = MOVE.radius) {
  const hx = room.cols / 2 - radius - 0.01;
  const hz = room.rows / 2 - radius - 0.01;
  return [Math.max(-hx, Math.min(hx, x)), Math.max(-hz, Math.min(hz, z))];
}

const STEP = 0.25; // path grid, m
/** Path grid: node (i, j) ↔ world point. Nodes sit every 25 cm, half a step in from the walls. */
function grid(room) {
  const nx = Math.round(room.cols / STEP);
  const nz = Math.round(room.rows / STEP);
  const toW = (i, j) => [(i + 0.5) * STEP - room.cols / 2, (j + 0.5) * STEP - room.rows / 2];
  const toN = ([x, z]) => [Math.max(0, Math.min(nx - 1, Math.floor((x + room.cols / 2) / STEP))), Math.max(0, Math.min(nz - 1, Math.floor((z + room.rows / 2) / STEP)))];
  return { nx, nz, toW, toN };
}

/** Is the straight line from a to b walkable? */
function clearLine(a, b, blocked, room) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (!isFree(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, blocked, room)) return false;
  }
  return true;
}

/**
 * A* on a 25 cm grid, 8 directions, then straightened where the line is clear.
 * Returns world waypoints ending at the target (or the nearest reachable point
 * if the target is blocked), or null if unreachable.
 */
export function findPath(from, to, blocked, room = ROOM) {
  const { nx, nz, toW, toN } = grid(room);
  const free = new Map();
  const ok = (i, j) => {
    if (i < 0 || j < 0 || i >= nx || j >= nz) return false;
    const k = i * 1000 + j;
    if (!free.has(k)) free.set(k, isFree(...toW(i, j), blocked, room));
    return free.get(k);
  };
  const target = clampToRoom(to, room);
  const targetFree = isFree(target[0], target[1], blocked, room);
  let goal = toN(target);
  if (!ok(...goal)) {
    // nearest free node to the target
    let best = null;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (!ok(i, j)) continue;
      const d = Math.hypot(i - goal[0], j - goal[1]);
      if (!best || d < best.d) best = { d, n: [i, j] };
    }
    if (!best) return null;
    goal = best.n;
  }
  let start = toN(from);
  if (!ok(...start)) {
    // standing right against something: start from the nearest free neighbour
    const near = [];
    for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) if (ok(start[0] + di, start[1] + dj)) near.push([start[0] + di, start[1] + dj, Math.hypot(di, dj)]);
    near.sort((a, b) => a[2] - b[2]);
    if (!near.length) return null;
    start = near[0];
  }
  const key = (n) => n[0] * 1000 + n[1];
  const gK = key(goal);
  const open = new Map([[key(start), { n: [start[0], start[1]], g: 0, f: 0 }]]);
  const came = new Map();
  const gScore = new Map([[key(start), 0]]);
  const closed = new Set();
  const h = (n) => Math.hypot(n[0] - goal[0], n[1] - goal[1]);
  while (open.size) {
    let curK = null; let cur = null;
    for (const [k, v] of open) if (!cur || v.f < cur.f) { cur = v; curK = k; }
    open.delete(curK);
    if (curK === gK) {
      const nodes = [cur.n];
      let k = curK;
      while (came.has(k)) { const prev = came.get(k); nodes.unshift(prev); k = key(prev); }
      let pts = nodes.map((n) => toW(...n));
      pts[pts.length - 1] = targetFree ? target : pts[pts.length - 1];
      // straighten: skip waypoints while the line stays clear
      const out = [];
      let anchor = from;
      for (let i = 0; i < pts.length; i++) {
        const next = pts[i + 1];
        if (next && clearLine(anchor, next, blocked, room)) continue;
        out.push(pts[i]);
        anchor = pts[i];
      }
      return out.length ? out : [target];
    }
    closed.add(curK);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue;
      const n = [cur.n[0] + dx, cur.n[1] + dz];
      const nk = key(n);
      if (closed.has(nk) || !ok(...n)) continue;
      if (dx && dz && (!ok(cur.n[0] + dx, cur.n[1]) || !ok(cur.n[0], cur.n[1] + dz))) continue;
      const g = cur.g + (dx && dz ? Math.SQRT2 : 1);
      if (g >= (gScore.get(nk) ?? Infinity)) continue;
      gScore.set(nk, g);
      came.set(nk, cur.n);
      open.set(nk, { n, g, f: g + h(n) });
    }
  }
  return null;
}

/** Nearest free standing point to (x, z) — used when furniture is placed on the character. */
export function nearestFreePoint([x, z], blocked, room = ROOM) {
  if (isFree(x, z, blocked, room)) return [x, z];
  const { nx, nz, toW } = grid(room);
  let best = null;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const p = toW(i, j);
    if (!isFree(p[0], p[1], blocked, room)) continue;
    const d = Math.hypot(p[0] - x, p[1] - z);
    if (!best || d < best.d) best = { d, p };
  }
  return best ? best.p : [x, z];
}

/** Simple jump physics step. state = { y, vy, grounded }. */
export function stepJump(state, dt, wantJump, m = MOVE) {
  let { y, vy, grounded } = state;
  let launched = false;
  if (grounded && wantJump) { vy = m.jumpSpeed; grounded = false; launched = true; }
  if (!grounded) {
    vy -= m.gravity * dt;
    y += vy * dt;
    if (y <= 0) { y = 0; vy = 0; grounded = true; }
  }
  return { y, vy, grounded, launched, landed: !state.grounded && grounded };
}
