// Real item shapes and 2D rectangle maths for placement, collision and walking.
//
// "Plan" coordinates: metres from the room's back-left corner, x → right, z → front.
// An OBB (oriented box) = { c: [x, z] centre, hw, hd: half width / depth, deg: turn }.
// Turning follows three.js rotation.y: +90° turns an item's front (+Z) to face +X.
import { ITEM_BOUNDS } from '../../config/itemBounds.js';
import { furnitureById } from '../../config/assets.js';

const RAD = Math.PI / 180;

/** Turn a local [x, z] vector by `deg`. */
export function turn([x, z], deg) {
  const a = deg * RAD;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c + z * s, -x * s + z * c];
}
export const unturn = (v, deg) => turn(v, -deg);
export const normDeg = (deg) => ((Math.round(deg) % 360) + 360) % 360;

/** An item's real footprint at 0°: { w, d, h, ox, oz } (ox, oz = centre offset from the model origin). */
export function itemShape(itemId) {
  const b = ITEM_BOUNDS[itemId];
  if (b) return { w: b[0], d: b[1], h: b[2], ox: b[3], oz: b[4] };
  const f = furnitureById[itemId]?.footprint || [1, 1];
  return { w: f[0] * 0.9, d: f[1] * 0.9, h: 1, ox: 0, oz: 0 };
}

/** The box an item covers when its origin is at `pos` (plan) turned `deg`. */
export function itemObb(itemId, pos, deg = 0, pad = 0) {
  const s = itemShape(itemId);
  const [ox, oz] = turn([s.ox, s.oz], deg);
  return { c: [pos[0] + ox, pos[1] + oz], hw: Math.max(0.01, s.w / 2 + pad), hd: Math.max(0.01, s.d / 2 + pad), deg };
}

export const rectObb = (x0, z0, x1, z1) => ({ c: [(x0 + x1) / 2, (z0 + z1) / 2], hw: Math.abs(x1 - x0) / 2, hd: Math.abs(z1 - z0) / 2, deg: 0 });

const axes = (o) => [turn([1, 0], o.deg), turn([0, 1], o.deg)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

export function corners(o) {
  const [u, v] = axes(o);
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [o.c[0] + u[0] * o.hw * a + v[0] * o.hd * b, o.c[1] + u[1] * o.hw * a + v[1] * o.hd * b]);
}

/** Do two boxes overlap by more than `eps` (separating-axis test)? */
export function overlaps(a, b, eps = 0.01) {
  for (const axis of [...axes(a), ...axes(b)]) {
    const project = (o) => {
      const [u, v] = axes(o);
      const r = o.hw * Math.abs(dot(u, axis)) + o.hd * Math.abs(dot(v, axis));
      const m = dot(o.c, axis);
      return [m - r, m + r];
    };
    const [a0, a1] = project(a);
    const [b0, b1] = project(b);
    if (a1 - eps <= b0 || b1 - eps <= a0) return false;
  }
  return true;
}

/** Point in the box's own frame. */
export function toLocal(o, [x, z]) {
  const [u, v] = axes(o);
  const d = [x - o.c[0], z - o.c[1]];
  return [dot(d, u), dot(d, v)];
}
export const contains = (o, p, margin = 0) => { const [lx, lz] = toLocal(o, p); return Math.abs(lx) <= o.hw - margin && Math.abs(lz) <= o.hd - margin; };

/** Distance from a point to a box (0 inside). */
export function distanceTo(o, p) {
  const [lx, lz] = toLocal(o, p);
  return Math.hypot(Math.max(Math.abs(lx) - o.hw, 0), Math.max(Math.abs(lz) - o.hd, 0));
}

/** Is the whole box inside a room of cols × rows? */
export function inside(o, cols, rows, eps = 0.02) {
  return corners(o).every(([x, z]) => x >= -eps && z >= -eps && x <= cols + eps && z <= rows + eps);
}

/** Axis-aligned bounds of a box. */
export function extent(o) {
  const cs = corners(o);
  return { x0: Math.min(...cs.map((c) => c[0])), x1: Math.max(...cs.map((c) => c[0])), z0: Math.min(...cs.map((c) => c[1])), z1: Math.max(...cs.map((c) => c[1])) };
}
