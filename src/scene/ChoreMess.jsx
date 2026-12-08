// What a chore looks like before it's done: the desk buried in paper, clothes heaped
// on the bed, a tower of dirty dishes… Level 1 = it needs doing; level 2 = you forgot,
// so it got worse (more of everything, spilling onto the floor, and flies).
// Everything is in the item's own space (origin = centre of its footprint on the floor,
// front = +Z), built from simple shapes so nothing needs loading.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { rbox, cylG, sphG, geo, mat } from './kit.js';

/* ── a tiny seeded random, so a mess stays the same mess ── */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/* ── materials and shapes ── */
const flat = new Map();
const flatMat = (color) => { if (!flat.has(color)) flat.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true })); return flat.get(color); };
const icoG = geo('mess-ico', () => new THREE.IcosahedronGeometry(1, 0));
const discG = geo('mess-disc', () => new THREE.CircleGeometry(1, 20));
const CLOTH = ['#D6B4B0', '#B4C2CB', '#C6BCCB', '#B6C1A8', '#E4D3A5', '#F08A5D', '#5B6E8C', '#FFFDF8', '#DED5C5', '#E8B4BE', '#75695C'];
const BOOK = ['#C98B6B', '#5B6E8C', '#B6C1A8', '#D6B4B0', '#E4D3A5', '#75695C', '#C6BCCB'];
const PAPER = '#FBF8F2';

/** A list of { g, m, p, r, s } → meshes. */
function Pieces({ list }) {
  return list.map((x, i) => (
    <mesh key={i} geometry={x.g} material={x.m} position={x.p} rotation={x.r || [0, 0, 0]} scale={x.s || 1} castShadow={x.shadow !== false} receiveShadow />
  ));
}

/* ── building blocks (each returns pieces) ── */
const R = (r, a, b) => a + r() * (b - a);
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const sheet = (r, x, y, z) => ({ g: rbox(0.21, 0.004, 0.28, 0.001), m: mat(PAPER), p: [x, y + 0.002, z], r: [R(r, -0.05, 0.05), R(r, 0, Math.PI), R(r, -0.05, 0.05)], shadow: false });
const paperStack = (r, x, y, z) => {
  const h = R(r, 0.06, 0.24);
  return [
    { g: rbox(0.22, h, 0.29, 0.004), m: mat('#F1ECE1'), p: [x, y + h / 2, z], r: [0, R(r, -0.3, 0.3), R(r, -0.04, 0.04)] },
    sheet(r, x + R(r, -0.04, 0.04), y + h, z + R(r, -0.04, 0.04)),
  ];
};
const ball = (r, x, y, z) => { const s = R(r, 0.025, 0.045); return { g: icoG, m: flatMat('#F3EEE4'), p: [x, y + s * 0.8, z], r: [r() * 3, r() * 3, r() * 3], s: [s, s * 0.85, s] }; };
const mug = (r, x, y, z) => [
  { g: cylG(0.04, 0.036, 0.09, 16), m: mat(pick(r, ['#D6B4B0', '#FFFDF8', '#B4C2CB', '#E4D3A5'])), p: [x, y + 0.045, z] },
  { g: cylG(0.033, 0.033, 0.004, 16), m: mat('#6B4A33'), p: [x, y + 0.08, z] },
  { g: discG, m: mat('#8A6A4E', { opacity: 0.5 }), p: [x + 0.05, y + 0.002, z + 0.02], r: [-Math.PI / 2, 0, 0], s: 0.045, shadow: false }, // coffee ring
];
const cloth = (r, x, y, z, size = 1) => {
  const s = R(r, 0.13, 0.24) * size;
  const color = pick(r, CLOTH);
  return [
    { g: sphG(0.5), m: mat(color, { roughness: 0.95 }), p: [x, y + s * 0.14, z], r: [R(r, -0.25, 0.25), r() * Math.PI, R(r, -0.25, 0.25)], s: [s * 1.25, s * 0.3, s] },
    { g: sphG(0.5), m: mat(color, { roughness: 0.95 }), p: [x + R(r, -0.06, 0.06), y + s * 0.2, z + R(r, -0.06, 0.06)], r: [0, r() * Math.PI, 0], s: [s * 0.7, s * 0.25, s * 0.55] },
  ];
};
/** a heap: clothes piled on each other, getting higher towards the middle */
const heap = (r, cx, y, cz, n, spread, size = 1) => {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * spread;
    const lift = (1 - d / spread) * 0.05 * Math.min(i, 10) * size;
    out.push(...cloth(r, cx + Math.cos(a) * d, y + lift, cz + Math.sin(a) * d * 0.8, size));
  }
  return out;
};
const sock = (r, x, y, z) => ({ g: cylG(0.022, 0.022, 0.14, 10), m: mat(pick(r, CLOTH)), p: [x, y + 0.02, z], r: [Math.PI / 2, r() * Math.PI, 0] });
const plate = (x, y, z, tilt = 0, spin = 0) => [
  { g: cylG(0.13, 0.1, 0.022, 22), m: mat('#F4EFE6', { roughness: 0.5 }), p: [x, y + 0.011, z], r: [tilt, spin, tilt * 0.5] },
  { g: discG, m: mat('#C9A27E'), p: [x + 0.03, y + 0.0235, z + 0.02], r: [-Math.PI / 2 + tilt, 0, 0], s: 0.045, shadow: false },
];
/** a leaning tower of plates */
const plateStack = (r, x, y, z, n) => {
  const out = [];
  let ox = 0, oz = 0;
  for (let i = 0; i < n; i++) {
    ox += R(r, -0.008, 0.012); oz += R(r, -0.008, 0.008);
    out.push(...plate(x + ox, y + i * 0.025, z + oz, R(r, -0.05, 0.05), r() * 6));
  }
  return out;
};
const bowl = (r, x, y, z) => [
  { g: cylG(0.1, 0.06, 0.07, 18), m: mat(pick(r, ['#FFFDF8', '#B4C2CB', '#D6B4B0'])), p: [x, y + 0.035, z], r: [R(r, -0.15, 0.15), 0, R(r, -0.15, 0.15)] },
  { g: cylG(0.088, 0.088, 0.004, 18), m: mat('#B5865A'), p: [x, y + 0.064, z] },
];
const pan = (r, x, y, z) => [
  { g: cylG(0.15, 0.14, 0.09, 24), m: mat('#4A4542', { roughness: 0.5, metalness: 0.4 }), p: [x, y + 0.045, z], r: [0, r() * 6, 0] },
  { g: cylG(0.135, 0.135, 0.004, 24), m: mat('#8C5A32'), p: [x, y + 0.085, z] },
  { g: rbox(0.24, 0.022, 0.035, 0.008), m: mat('#3A3634'), p: [x + 0.22, y + 0.07, z], r: [0, R(r, -0.6, 0.6), 0] },
];
const spill = (r, x, y, z, color = '#B07A4F', size = 1) => ({ g: discG, m: mat(color, { opacity: 0.55 }), p: [x, y + 0.003, z], r: [-Math.PI / 2, 0, 0], s: [R(r, 0.05, 0.12) * size, R(r, 0.04, 0.09) * size, 1], shadow: false });
const book = (r, x, y, z) => ({ g: rbox(0.16, 0.035, 0.22, 0.006), m: mat(pick(r, BOOK)), p: [x, y + 0.018, z], r: [R(r, -0.1, 0.1), r() * Math.PI, R(r, -0.1, 0.1)] });
const tiltedBook = (r, x, y, z) => ({ g: rbox(0.035, 0.22, 0.16, 0.006), m: mat(pick(r, BOOK)), p: [x, y + 0.1, z], r: [0, R(r, -0.4, 0.4), R(r, 0.5, 1.2) * (r() < 0.5 ? -1 : 1)] });
const dust = (r, x, y, z, s = 1) => { const k = R(r, 0.018, 0.04) * s; return { g: icoG, m: flatMat('#B9B4AC'), p: [x, y + k * 0.6, z], r: [r() * 3, r() * 3, r() * 3], s: [k, k * 0.7, k] }; };
const leaf = (r, x, y, z) => ({ g: rbox(0.06, 0.003, 0.028, 0.001), m: mat(pick(r, ['#B8935A', '#C9A86A', '#8F6B3E', '#A8A05E'])), p: [x, y + 0.003, z], r: [R(r, -0.2, 0.2), r() * 6, R(r, -0.2, 0.2)], shadow: false });
const record = (r, x, y, z) => [
  { g: cylG(0.15, 0.15, 0.004, 28), m: mat('#1E1C1B', { roughness: 0.35 }), p: [x, y + 0.004, z], r: [R(r, -0.05, 0.05), 0, R(r, -0.05, 0.05)] },
  { g: cylG(0.05, 0.05, 0.005, 16), m: mat(pick(r, ['#F08A5D', '#E4D3A5', '#D6B4B0', '#B4C2CB'])), p: [x, y + 0.0065, z] },
];
const sleeve = (r, x, y, z) => ({ g: rbox(0.31, 0.005, 0.31, 0.003), m: mat(pick(r, BOOK)), p: [x, y + 0.003, z], r: [R(r, -0.06, 0.06), r() * 6, 0] });
const cushion = (r, x, y, z) => ({ g: rbox(0.42, 0.14, 0.42, 0.06), m: mat(pick(r, ['#D6B4B0', '#B6C1A8', '#C6BCCB', '#E4D3A5'])), p: [x, y + 0.08, z], r: [R(r, -0.5, 0.5), r() * 6, R(r, -0.5, 0.5)] });
const wrapper = (r, x, y, z) => ({ g: rbox(0.1, 0.01, 0.07, 0.004), m: mat(pick(r, ['#F08A5D', '#E4D3A5', '#C98B6B', '#5B6E8C'])), p: [x, y + 0.006, z], r: [R(r, -0.3, 0.3), r() * 6, R(r, -0.3, 0.3)] });
const crumbs = (r, x, y, z, n = 6) => Array.from({ length: n }, () => ({ g: icoG, m: flatMat('#C9A27E'), p: [x + R(r, -0.08, 0.08), y + 0.006, z + R(r, -0.06, 0.06)], s: R(r, 0.006, 0.012), shadow: false }));
const towel = (r, x, y, z) => heap(r, x, y, z, 2, 0.06, 1.4);
const bottle = (r, x, y, z) => ({ g: cylG(0.03, 0.035, 0.16, 12), m: mat(pick(r, ['#B4C2CB', '#E8B4BE', '#B6C1A8', '#FFFDF8'])), p: [x, y + 0.035, z], r: [Math.PI / 2, r() * 6, 0] });
const blob = (r, x, y, z, color, s = 0.02) => ({ g: sphG(0.5), m: mat(color, { roughness: 0.4 }), p: [x, y + s * 0.3, z], s: [s * 2, s, s * 1.6] });

/* ── where on an item: its top, its front, the floor around it ── */
function frame(b, top) {
  const [w, d, h, cx, cz] = b;
  return { w, d, h, cx, cz, top: top ?? h, x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, front: cz + d / 2 };
}
const inside = (r, f, pad = 0.08) => [R(r, f.x0 + pad, f.x1 - pad), R(r, f.z0 + pad, f.z1 - pad)];
const onFloorFront = (r, f, reach = 0.55) => [R(r, f.x0 - 0.15, f.x1 + 0.15), R(r, f.front + 0.06, f.front + reach)];
const around = (r, f, reach = 0.4) => {
  const a = r() * Math.PI * 2;
  const rx = f.w / 2 + R(r, 0.05, reach), rz = f.d / 2 + R(r, 0.05, reach);
  return [f.cx + Math.cos(a) * rx, f.cz + Math.sin(a) * rz];
};
const times = (n, fn) => Array.from({ length: Math.round(n) }, (_, i) => fn(i)).flat();

/* ── each chore's mess (L = 1 needs doing, 2 forgotten) ── */
const MESS = {
  tidy_desk(r, f, L) {
    const y = f.top;
    return [
      ...times(4 + L * 3, () => { const [x, z] = inside(r, f, 0.14); return paperStack(r, x, y, z); }),
      ...times(5 + L * 5, () => { const [x, z] = inside(r, f, 0.06); return sheet(r, x, y + R(r, 0, 0.01), z); }),
      ...times(8 + L * 8, () => { const [x, z] = inside(r, f, 0.05); return ball(r, x, y, z); }),
      ...times(1 + L * 2, () => { const [x, z] = inside(r, f, 0.1); return mug(r, x, y, z); }),
      ...times(L * 2, () => { const [x, z] = inside(r, f, 0.12); return book(r, x, y, z); }),
      // it spills onto the floor
      ...times(4 + L * 8, () => { const [x, z] = onFloorFront(r, f, 0.35 + L * 0.25); return r() < 0.5 ? ball(r, x, 0, z) : sheet(r, x, 0, z); }),
    ];
  },
  make_bed(r, f, L) {
    const y = f.top;
    return [
      // clothes everywhere on the bed, piled high
      ...heap(r, f.cx, y, f.cz + 0.45, 6 + L * 6, f.w * 0.4, 1.5),
      ...heap(r, f.cx, y, f.cz - 0.15, 5 + L * 6, f.w * 0.4, 1.5),
      ...heap(r, f.cx + R(r, -0.2, 0.2), y, f.cz - 0.6, 3 + L * 3, 0.25, 1.2),
      ...heap(r, f.x1 + 0.3, 0, f.cz + 0.35, 3 + L * 4, 0.22, 1.3), // and on the floor beside it
      cushion(r, f.x1 + 0.25, 0, f.cz - 0.5), // a pillow on the floor
      ...times(2 + L * 3, () => { const [x, z] = around(r, f, 0.5); return sock(r, x, 0, z); }),
      ...(L > 1 ? [...plate(f.cx - 0.2, y + 0.06, f.cz + 0.5, 0.1), ...mug(r, f.cx + 0.25, y + 0.05, f.cz + 0.6), ...heap(r, f.x0 - 0.3, 0, f.cz + 0.3, 6, 0.25)] : []),
    ];
  },
  fold_clothes(r, f, L) {
    const [, z] = [0, f.front + 0.3];
    return [
      ...heap(r, f.cx, 0, z, 10 + L * 10, 0.35 + L * 0.12, 1.3),
      ...times(2 + L * 3, () => { const [x, zz] = onFloorFront(r, f, 0.6 + L * 0.3); return sock(r, x, 0, zz); }),
    ];
  },
  water_plant(r, f, L) {
    return times(5 + L * 8, () => { const [x, z] = around(r, f, 0.15 + L * 0.12); return leaf(r, x, 0, z); });
  },
  play_record(r, f, L) {
    return [
      ...times(2 + L * 2, () => sleeve(r, R(r, -0.35, 0.35), 0, R(r, -0.05, 0.25))),
      ...times(2 + L * 2, () => record(r, R(r, -0.35, 0.35), 0.006, R(r, -0.05, 0.25))),
    ];
  },
  wash_dishes(r, f, L) {
    const y = f.top;
    const xs = [f.x1 - 0.14, f.x0 + 0.14, f.cx + 0.15, f.cx - 0.2];
    return [
      // towers of dirty plates, taller when forgotten
      ...times(2 + L, (i) => plateStack(r, xs[i], y, f.cz + R(r, -0.05, 0.08), 9 + L * 5 + i * 2)),
      // bowls stacked in each other
      ...times(1 + L, (i) => times(3 + i, (k) => bowl(r, f.cx + R(r, -0.25, 0.25) * (i ? 1 : 0), y + k * 0.045, f.cz + 0.05 + R(r, -0.01, 0.01)))),
      ...times(2 + L * 2, () => { const [x, z] = inside(r, f, 0.1); return bowl(r, x, y + 0.01, z); }),
      ...times(1 + L * 2, () => { const [x, z] = inside(r, f, 0.1); return mug(r, x, y, z); }),
      ...pan(r, f.cx - 0.05, y - 0.07, f.cz), // in the sink
      ...times(2 + L * 2, () => { const [x, z] = inside(r, f, 0.06); return spill(r, x, y, z); }),
      ...times(L * 3, () => { const [x, z] = onFloorFront(r, f, 0.5); return plate(x, 0, z, R(r, -0.2, 0.2), r() * 6); }),
      ...times(L, () => { const [x, z] = onFloorFront(r, f, 0.4); return plateStack(r, x, 0, z, 6 + L * 2); }),
    ];
  },
  cook(r, f, L) {
    const y = f.top;
    return [
      ...pan(r, f.x0 + 0.2, y, f.cz + 0.1),
      ...pan(r, f.x1 - 0.2, y, f.cz - 0.1),
      ...pan(r, f.x0 + 0.22, y + 0.09, f.cz + 0.12), // piled in each other
      ...pan(r, f.x1 - 0.2, y + 0.09, f.cz + 0.15),
      ...times(3 + L * 3, () => { const [x, z] = inside(r, f, 0.05); return spill(r, x, y, z, pick(r, ['#B07A4F', '#C9583A', '#E4B04A'])); }),
      ...times(L, () => { const [x, z] = onFloorFront(r, f, 0.4); return pan(r, x, 0, z); }),
      ...times(L * 3, () => { const [x, z] = onFloorFront(r, f, 0.5); return spill(r, x, 0, z, '#B07A4F', 1.6); }),
    ];
  },
  make_tea(r, f, L) {
    return times(2 + L * 2, () => { const [x, z] = around(r, f, 0.1); return [...mug(r, x, 0, z), blob(r, x + 0.06, 0, z, '#8A5A3A', 0.02)]; });
  },
  brush_teeth(r, f, L) {
    const y = f.top;
    return [
      ...times(6 + L * 6, () => { const [x, z] = inside(r, f, 0.05); return blob(r, x, y, z, pick(r, ['#E9FBF6', '#9FE3D5', '#FFFFFF']), 0.028); }),
      ...times(2 + L * 2, () => { const [x, z] = inside(r, f, 0.1); return bottle(r, x, y, z); }),
      bottle(r, f.x0 + 0.12, y, f.cz + 0.05),
      ...towel(r, f.cx + 0.2, 0, f.front + 0.25),
      ...(L > 1 ? [...towel(r, f.cx - 0.3, 0, f.front + 0.4), ...times(3, () => { const [x, z] = onFloorFront(r, f, 0.5); return spill(r, x, 0, z, '#BFE6F2', 1.4); })] : []),
    ];
  },
  shower(r, f, L) {
    return [
      ...heap(r, f.x1 + 0.3, 0, f.cz + 0.2, 4 + L * 4, 0.22, 1.2),
      ...times(2 + L * 3, () => { const [x, z] = onFloorFront(r, f, 0.5); return spill(r, x, 0, z, '#BFE6F2', 1.5); }),
    ];
  },
  scrub_tub(r, f, L) {
    const water = 0.615;
    return [
      { g: rbox(f.w - 0.32, 0.004, f.d - 0.3, 0.002), m: mat('#7C6A4E', { opacity: 0.25 + L * 0.15 }), p: [f.cx, water + 0.004, f.cz], shadow: false },
      ...times(5 + L * 6, () => { const [x, z] = inside(r, f, 0.2); return spill(r, x, water + 0.006, z, '#6E5B40'); }),
      ...times(2 + L, () => { const [x, z] = around(r, f, 0.3); return bottle(r, x, 0, z); }),
      ...(L > 1 ? towel(r, f.cx, 0, f.front + 0.3) : []),
    ];
  },
  fluff_cushions(r, f, L) {
    const y = f.top;
    return [
      ...times(2 + L, () => { const [x, z] = onFloorFront(r, f, 0.5); return cushion(r, x, 0, z); }),
      ...heap(r, f.cx - 0.35, y, f.cz, 4 + L * 3, 0.3, 1.7), // a crumpled blanket
      ...heap(r, f.cx + 0.4, y, f.cz + 0.05, 3 + L * 3, 0.25, 1.5),
      ...times(3 + L * 4, () => { const [x, z] = inside(r, f, 0.12); return wrapper(r, x, y + 0.02, z); }),
      ...times(2 + L * 2, () => { const [x, z] = inside(r, f, 0.15); return crumbs(r, x, y + 0.01, z); }),
      ...(L > 1 ? times(5, () => { const [x, z] = onFloorFront(r, f, 0.6); return wrapper(r, x, 0, z); }) : []),
    ];
  },
  dust_tv(r, f, L) {
    return [
      ...times(12 + L * 12, () => { const [x, z] = around(r, f, 0.6); return dust(r, x, 0, z, 1.5 + L * 0.5); }),
      ...times(6 + L * 6, () => { const [x, z] = inside(r, f, 0.1); return dust(r, x, f.top, z, 1); }),
      ...times(3 + L * 3, () => { const [x, z] = inside(r, f, 0.15); return sheet(r, x, f.top, z); }), // old flyers and mail
    ];
  },
  sort_books(r, f, L) {
    return [
      ...times(6 + L * 8, () => { const [x, z] = onFloorFront(r, f, 0.35 + L * 0.2); return book(r, x, 0, z); }),
      ...times(2 + L * 2, () => { const [x, z] = onFloorFront(r, f, 0.2); return tiltedBook(r, x, 0, z); }),
    ];
  },
};

/** Little flies circling a forgotten mess. */
function Flies({ at, n = 6, radius = 0.25 }) {
  const refs = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const k = t * (1.8 + (i % 3) * 0.7) + i * 2.1;
      m.position.set(at[0] + Math.cos(k) * radius * (0.6 + 0.4 * Math.sin(k * 1.7 + i)), at[1] + Math.sin(k * 2.3 + i) * 0.08, at[2] + Math.sin(k) * radius * (0.6 + 0.4 * Math.cos(k * 1.3)));
    });
  });
  return Array.from({ length: n }, (_, i) => (
    <mesh key={i} ref={(m) => { refs.current[i] = m; }} geometry={sphG(0.5)} material={mat('#2B2622')} scale={[0.018, 0.012, 0.018]} />
  ));
}

/**
 * The mess for one chore at one item. level 1 = needs doing, 2 = forgotten.
 * bounds = [w, d, h, cx, cz]; top = the height things sit at (a bed's mattress, a counter).
 */
export default function ChoreMess({ choreId, uid, bounds, top, level, extra }) {
  const make = MESS[choreId];
  const list = useMemo(() => {
    if (!make) return [];
    const f = frame(bounds, top);
    return make(rng(hash(`${uid}:${choreId}`)), f, level);
  }, [make, uid, choreId, level, bounds, top]);
  if (!make) return null;
  const f = frame(bounds, top);
  return (
    <group>
      <Pieces list={list} />
      {extra}
      {level > 1 && <Flies at={[f.cx, Math.min(f.top, 1.2) + 0.25, f.cz + 0.1]} radius={Math.max(0.2, f.w * 0.3)} />}
    </group>
  );
}

export const HAS_MESS = new Set(Object.keys(MESS));
