// ⚠️ THE MIMO COLLECTION — extra furniture, plants and decor built in code from
// simple shapes, in the Mimo palette, so the catalogue has more to discover while
// the team models the real thing. Same convention as fixtures.js: 1 unit = 1 m,
// origin = centre of the footprint on the floor, front = +Z, back against −Z;
// wall pieces hang from their origin and face +Z.
//
// An item uses one with `file: 'proc:<name>'` in src/config/assets.js (→ COLLECTION_ITEMS).
import * as THREE from 'three';
import { C, CHROME } from './kit.js';

const TAU = Math.PI * 2;
const rnd = (i, k = 1) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

/* ── shared bits ──────────────────────────────────────── */
/** A plant pot with a rim and soil. Returns the soil height. */
function pot(k, r, h, color, [x, z] = [0, 0], y = 0, { taper = 0.82, rim = true } = {}) {
  k.cyl(r, r * taper, h, color, [x, y, z]);
  if (rim) k.cyl(r * 1.06, r * 1.06, h * 0.14, color, [x, y + h * 0.86, z]);
  k.cyl(r * 0.94, r * 0.94, 0.01, C.soil, [x, y + h * 0.9, z]);
  return y + h * 0.91;
}
/** Leaves in a ring around a stem (rosettes, flower petals). */
function ring(k, kind, n, size, color, at, { tilt = 1, yaw0 = 0, ...o } = {}) {
  for (let i = 0; i < n; i++) k.leaf(kind, size, color, at, { yaw: yaw0 + (i / n) * TAU, tilt, ...o });
}
function flower(k, [x, y, z], color, size = 0.035, centre = C.butter, tilt = 1.25) {
  ring(k, 'petal', 5, size, color, [x, y, z], { tilt });
  k.ball(size * 0.3, centre, [x, y - size * 0.2, z]);
}
function books(k, x0, x1, y, z, depth = 0.2, seed = 1) {
  const cols = [C.rose, C.mist, C.honey, C.sage, C.lilac, C.cocoa, C.porcelain];
  let x = x0;
  let i = seed;
  while (x < x1 - 0.04) {
    const w = 0.035 + rnd(i) * 0.03;
    const h = 0.16 + rnd(i, 2) * 0.09;
    k.box(w, h, depth, cols[i % cols.length], [x + w / 2, y, z], { r: 0.005 });
    x += w + 0.004;
    i++;
  }
}
function drawerFront(k, w, h, [x, y, z], color, knob = C.honey) {
  k.box(w, h, 0.012, color, [x, y, z], { r: 0.01 });
  k.ball(0.016, knob, [x, y + h / 2 - 0.016, z + 0.012], { metalness: 0.3 });
}

/* ══ PLANT CORNER ═════════════════════════════════════════ */
const plants = {
  monstera(k) {
    const top = pot(k, 0.17, 0.32, C.sage, [0, 0], 0, { taper: 0.78 });
    const leaves = [[0, 0.62, 0.85, 0.36], [1.1, 0.78, 0.65, 0.38], [2.2, 0.55, 0.9, 0.33], [3.2, 0.85, 0.55, 0.37], [4.3, 0.7, 0.75, 0.35], [5.3, 0.5, 0.95, 0.3], [0.6, 0.95, 0.4, 0.32]];
    leaves.forEach(([yaw, h, tilt, size], i) => {
      const r = 0.06 + (i % 3) * 0.04;
      const end = [Math.sin(yaw) * r * 2, top + h, Math.cos(yaw) * r * 2];
      k.rod([Math.sin(yaw) * 0.02, top, Math.cos(yaw) * 0.02], end, 0.008, C.leafDark);
      k.leaf('monstera', size, i % 2 ? C.leaf : C.leafDark, end, { yaw, tilt });
    });
  },
  fiddle_leaf(k) {
    const top = pot(k, 0.16, 0.34, C.porcelain, [0, 0], 0, { taper: 0.85 });
    k.rod([0, top, 0], [0.02, 1.12, -0.01], 0.018, C.woodDark);
    k.rod([0.02, 0.95, -0.01], [0.16, 1.32, 0.04], 0.012, C.woodDark);
    for (let i = 0; i < 16; i++) {
      const y = 0.62 + i * 0.055;
      const yaw = i * 2.4;
      const off = i > 10 ? 0.1 : 0.03;
      k.leaf('round', 0.2 + rnd(i) * 0.06, i % 3 ? C.leafDark : C.leaf, [Math.sin(yaw) * off + (i > 10 ? 0.1 : 0), y, Math.cos(yaw) * off], { yaw, tilt: 0.55 + rnd(i, 3) * 0.5 });
    }
  },
  snake_plant(k) {
    const top = pot(k, 0.13, 0.27, C.porcelain, [0, 0], 0, { taper: 0.95 });
    k.cyl(0.133, 0.133, 0.035, C.cocoa, [0, 0.12, 0]);
    for (let i = 0; i < 10; i++) {
      const yaw = (i / 10) * TAU + rnd(i) * 0.4;
      const r = 0.03 + rnd(i, 2) * 0.05;
      k.leaf('blade', 0.42 + rnd(i, 3) * 0.32, [C.leafDark, C.leaf, '#6E9A6A'][i % 3], [Math.sin(yaw) * r, top - 0.01, Math.cos(yaw) * r], { yaw, tilt: 0.05 + rnd(i, 4) * 0.22, width: 0.55 });
    }
  },
  cactus(k) {
    const top = pot(k, 0.15, 0.24, C.terracotta, [0, 0], 0, { taper: 0.8 });
    const green = '#86A87B';
    k.cyl(0.075, 0.085, 0.62, green, [0, top, 0], { seg: 12 });
    k.ball(0.075, green, [0, top + 0.58, 0]);
    // arms
    [[-1, 0.28, 0.22], [1, 0.4, 0.16]].forEach(([s, y, h]) => {
      k.cyl(0.04, 0.04, 0.12, green, [s * 0.1, top + y, 0], { rz: Math.PI / 2, seg: 10 });
      k.cyl(0.045, 0.045, h, green, [s * 0.16, top + y - 0.04, 0], { seg: 10 });
      k.ball(0.045, green, [s * 0.16, top + y - 0.08 + h, 0]);
    });
    flower(k, [0, top + 0.72, 0], C.blush, 0.04, C.butter, 0.9);
  },
  orchid(k) {
    const top = pot(k, 0.06, 0.1, C.porcelain, [0, 0], 0, { taper: 0.9 });
    [0, 2.1, 4.2].forEach((yaw, i) => k.leaf('oval', 0.13, i % 2 ? C.leaf : C.leafDark, [0, top, 0], { yaw, tilt: 1.25, width: 1.3 }));
    k.rod([0, top, 0], [0.01, top + 0.28, 0], 0.003, C.woodDark);
    const pts = [[0.02, 0.3], [0.06, 0.33], [0.1, 0.34], [0.14, 0.33], [0.17, 0.3]];
    k.rod([0.01, top + 0.28, 0], [0.17, top + 0.3, 0.02], 0.003, C.leafDark);
    pts.forEach(([x, y], i) => flower(k, [x, top + y, 0.02], i % 2 ? C.petal : '#F7EDF2', 0.035 - i * 0.002, C.blush, 1.45));
  },
  tulips(k) {
    k.cyl(0.05, 0.045, 0.17, '#DCE9EF', [0, 0, 0], { opacity: 0.55, roughness: 0.1 });
    k.cyl(0.044, 0.044, 0.1, '#C9DCE4', [0, 0.005, 0], { opacity: 0.4 });
    const heads = [C.rose, C.coral, C.butter, C.rose, C.blush, C.petal];
    heads.forEach((c, i) => {
      const yaw = (i / heads.length) * TAU;
      const r = 0.05 + rnd(i) * 0.04;
      const end = [Math.sin(yaw) * r, 0.3 + rnd(i, 2) * 0.09, Math.cos(yaw) * r];
      k.rod([0, 0.14, 0], end, 0.004, C.leaf);
      k.ball(0.026, c, [end[0], end[1] - 0.005, end[2]], { sy: 1.45 });
    });
    [0.8, 3.6].forEach((yaw) => k.leaf('blade', 0.16, C.leafLight, [0, 0.15, 0], { yaw, tilt: 0.5, width: 0.6 }));
  },
  succulents(k) {
    k.box(0.32, 0.08, 0.13, C.porcelain, [0, 0, 0], { r: 0.02 });
    k.box(0.3, 0.01, 0.11, C.soil, [0, 0.07, 0], { r: 0.004 });
    [[-0.1, C.sage, 0.055], [0.0, '#B8C9A4', 0.045], [0.1, '#C9B8C2', 0.05]].forEach(([x, col, s], i) => {
      ring(k, 'oval', 8, s, col, [x, 0.08, 0], { tilt: 1.2, yaw0: i });
      ring(k, 'oval', 6, s * 0.7, col, [x, 0.085, 0], { tilt: 0.7, yaw0: i + 0.4 });
      k.ball(0.012, col, [x, 0.08, 0]);
    });
  },
  hanging_pothos(k) {
    // a wall planter hanging from its hook, vines trailing down
    k.cyl(0.004, 0.004, 0.3, C.cocoa, [0, -0.3, 0.1]);
    k.cyl(0.1, 0.08, 0.13, C.terracotta, [0, -0.43, 0.12]);
    k.cyl(0.095, 0.095, 0.01, C.soil, [0, -0.31, 0.12]);
    for (let v = 0; v < 5; v++) {
      const yaw = -1.2 + v * 0.6;
      let [x, y, z] = [Math.sin(yaw) * 0.08, -0.31, 0.12 + Math.cos(yaw) * 0.08];
      for (let i = 0; i < 6 + (v % 3); i++) {
        const nx = x + Math.sin(yaw) * 0.03;
        const nz = z + 0.012;
        const ny = y - 0.07;
        k.rod([x, y, z], [nx, ny, nz], 0.003, C.leafDark);
        k.leaf('round', 0.07, i % 2 ? C.leaf : C.leafLight, [nx, ny, nz], { yaw: yaw + (i % 2 ? 0.8 : -0.8), tilt: 1.9 });
        [x, y, z] = [nx, ny, nz];
      }
    }
    ring(k, 'round', 7, 0.08, C.leaf, [0, -0.3, 0.12], { tilt: 1.1 });
  },
  herbs(k) {
    [[-0.11, C.terracotta, 'oval', C.leafLight], [0, C.honey, 'round', C.leaf], [0.11, C.terracotta, 'blade', C.leafDark]].forEach(([x, potCol, kind, col], i) => {
      const top = pot(k, 0.045, 0.08, potCol, [x, 0], 0, { taper: 0.85 });
      for (let j = 0; j < 7; j++) {
        const yaw = (j / 7) * TAU + i;
        k.leaf(kind, kind === 'blade' ? 0.1 : 0.05, col, [x + Math.sin(yaw) * 0.01, top + (j % 3) * 0.02, Math.cos(yaw) * 0.01], { yaw, tilt: 0.5 + (j % 2) * 0.4, width: kind === 'blade' ? 0.4 : 1 });
      }
    });
  },
  eucalyptus(k) {
    k.cyl(0.04, 0.055, 0.22, C.porcelain, [0, 0, 0], { seg: 18 });
    k.cyl(0.03, 0.04, 0.05, C.porcelain, [0, 0.21, 0], { seg: 18 });
    for (let s = 0; s < 4; s++) {
      const yaw = s * 1.6;
      const end = [Math.sin(yaw) * 0.12, 0.55 + rnd(s) * 0.1, Math.cos(yaw) * 0.08];
      k.rod([0, 0.24, 0], end, 0.003, C.cocoa);
      for (let i = 1; i <= 6; i++) {
        const t = i / 7;
        const p = [end[0] * t, 0.24 + (end[1] - 0.24) * t, end[2] * t];
        k.leaf('round', 0.055, '#A3B8A8', p, { yaw: yaw + (i % 2 ? 1.5 : -1.5), tilt: 1.3 });
      }
    }
  },
};

/* ══ COZY BEDROOM ═════════════════════════════════════════ */
const bedroom = {
  dresser(k) {
    [[-0.44, -0.18], [0.44, -0.18], [-0.44, 0.18], [0.44, 0.18]].forEach(([x, z]) => k.cyl(0.02, 0.016, 0.08, C.woodDark, [x, 0, z]));
    k.box(1.0, 0.72, 0.46, '#EBDAD6', [0, 0.08, 0], { r: 0.03 });
    [0.12, 0.34, 0.56].forEach((y) => [-0.24, 0.24].forEach((x) => drawerFront(k, 0.44, 0.19, [x, y, 0.235], '#F2E5E2')));
    k.box(1.04, 0.03, 0.5, C.wood, [0, 0.8, 0], { r: 0.012 });
  },
  bed_bench(k) {
    [[-0.44, -0.15], [0.44, -0.15], [-0.44, 0.15], [0.44, 0.15]].forEach(([x, z]) => k.cyl(0.022, 0.016, 0.3, C.woodDark, [x, 0, z]));
    k.box(1.0, 0.08, 0.38, C.wood, [0, 0.3, 0], { r: 0.02 });
    k.box(0.98, 0.09, 0.36, C.rose, [0, 0.37, 0], { r: 0.04 });
    [-0.25, 0, 0.25].forEach((x) => k.ball(0.01, '#C49C97', [x, 0.455, 0]));
  },
  floor_mirror(k) {
    const g = k.group([0, 0, -0.05]);
    g.rotation.x = -0.1;
    k.box(0.56, 1.62, 0.05, C.wood, [0, 0.02, 0], { r: 0.05, parent: g });
    k.box(0.46, 1.5, 0.01, '#E3EDF1', [0, 0.08, 0.028], { r: 0.04, metalness: 0.5, roughness: 0.1, parent: g });
    k.box(0.04, 0.4, 0.004, '#FFFFFF', [-0.1, 0.9, 0.036], { r: 0.002, rz: 0.5, opacity: 0.5, parent: g });
    k.box(0.5, 0.03, 0.2, C.woodDark, [0, 0, 0.05], { r: 0.01 });
  },
  laundry_basket(k) {
    k.cyl(0.2, 0.17, 0.42, C.honey, [0, 0, 0], { seg: 24 });
    [0.08, 0.18, 0.28, 0.38].forEach((y) => k.cyl(0.203 - y * 0.06, 0.203 - y * 0.06, 0.02, '#D2BF8A', [0, y, 0], { seg: 24 }));
    k.ball(0.11, C.lilac, [-0.05, 0.36, 0.02], { sy: 0.6 });
    k.ball(0.09, C.mist, [0.07, 0.38, -0.04], { sy: 0.55 });
    k.box(0.16, 0.03, 0.3, C.rose, [0.12, 0.36, 0.1], { r: 0.012, rz: -0.6, ry: 0.4 });
  },
  vanity(k) {
    [[-0.45, -0.17], [0.45, -0.17], [-0.45, 0.17], [0.45, 0.17]].forEach(([x, z]) => k.cyl(0.02, 0.015, 0.68, C.porcelain, [x, 0, z]));
    k.box(1.0, 0.07, 0.42, C.porcelain, [0, 0.68, 0], { r: 0.02 });
    drawerFront(k, 0.36, 0.05, [0, 0.69, 0.212], '#F3EEE4', C.rose);
    k.cyl(0.3, 0.3, 0.03, C.honey, [0, 0.75 + 0.3, -0.17], { rx: Math.PI / 2, seg: 40 });
    k.cyl(0.27, 0.27, 0.01, '#E3EDF1', [0, 0.75 + 0.3, -0.15], { rx: Math.PI / 2, seg: 40, metalness: 0.5, roughness: 0.1 });
    k.box(0.05, 0.04, 0.05, C.honey, [0, 0.75, -0.17]);
    k.cyl(0.025, 0.025, 0.08, C.blush, [0.34, 0.75, 0.05]);
    k.cyl(0.03, 0.03, 0.05, C.lilac, [0.26, 0.75, 0.08]);
  },
  clothes_rack(k) {
    [-0.5, 0.5].forEach((x) => { k.cyl(0.015, 0.015, 1.4, C.metal, [x, 0, 0], CHROME); k.box(0.05, 0.03, 0.42, C.metal, [x, 0, 0], CHROME); });
    k.cyl(0.015, 0.015, 1.02, C.metal, [0, 1.38, 0], { rz: Math.PI / 2, ...CHROME });
    k.box(1.0, 0.02, 0.36, C.wood, [0, 0.18, 0]);
    const clothes = [C.sage, C.rose, C.oat, C.mist, C.honey, C.lilac, C.cocoa];
    clothes.forEach((c, i) => {
      const x = -0.4 + i * 0.13;
      k.rod([x, 1.38, 0], [x, 1.32, 0], 0.004, C.metal);
      k.box(0.32, 0.55 + rnd(i) * 0.2, 0.05, c, [x, 0.78 - rnd(i) * 0.2, 0], { r: 0.02, ry: Math.PI / 2 + (rnd(i, 2) - 0.5) * 0.3 });
    });
    [[-0.2, C.rose], [0.15, C.cocoa]].forEach(([x, c]) => k.box(0.1, 0.06, 0.2, c, [x, 0.2, 0.02], { r: 0.025 }));
  },
  table_lamp(k) {
    k.ball(0.075, C.rose, [0, 0, 0], { sy: 1.15 });
    k.cyl(0.008, 0.008, 0.14, C.honey, [0, 0.16, 0], { metalness: 0.4 });
    k.cyl(0.08, 0.13, 0.15, '#FFF3DC', [0, 0.27, 0], { emissive: '#FFE2B0', emissiveIntensity: 0.55, name: 'glow' });
  },
  canopy_bed(k) {
    // level 5: a four-poster in oak, a linen canopy and a bouclé duvet (finishes.js)
    const posts = [[-0.72, -1.0], [0.72, -1.0], [-0.72, 1.0], [0.72, 1.0]];
    posts.forEach(([x, z]) => k.box(0.06, 1.95, 0.06, C.woodDark, [x, 0, z], { r: 0.012 }));
    [-1.0, 1.0].forEach((z) => k.box(1.5, 0.05, 0.05, C.woodDark, [0, 1.92, z], { r: 0.01 }));
    [-0.72, 0.72].forEach((x) => k.box(0.05, 0.05, 2.05, C.woodDark, [x, 1.92, 0], { r: 0.01 }));
    k.box(1.5, 0.26, 2.06, C.woodDark, [0, 0.12, 0], { r: 0.03 });
    k.box(1.46, 0.6, 0.08, C.woodDark, [0, 0.3, -1.0], { r: 0.03 });
    k.box(1.4, 0.2, 1.96, C.porcelain, [0, 0.38, 0], { r: 0.05 });
    k.box(1.46, 0.08, 1.4, '#EFE6DA', [0, 0.56, 0.28], { r: 0.04 });
    k.box(1.3, 0.04, 0.34, C.sage, [0, 0.62, 0.72], { r: 0.02 });
    [[-0.34, C.oat], [0.34, C.oat], [-0.18, C.rose], [0.2, C.sage]].forEach(([x, c], i) => k.box(i < 2 ? 0.52 : 0.36, i < 2 ? 0.32 : 0.26, 0.12, c, [x, 0.58, i < 2 ? -0.82 : -0.68], { r: 0.06, rx: -0.2 }));
    // linen drapes tied at the posts, and a sheer canopy on top
    posts.forEach(([x, z]) => k.box(0.16, 1.35, 0.1, C.linen, [x + (x < 0 ? 0.08 : -0.08), 0.55, z], { r: 0.04 }));
    k.box(1.5, 0.02, 2.05, C.linen, [0, 1.97, 0], { r: 0.008 });
  },
  jewelry_box(k) {
    k.box(0.2, 0.07, 0.13, C.woodDark, [0, 0, 0], { r: 0.012 });
    k.box(0.2, 0.012, 0.13, C.rose, [0, 0.07, 0], { r: 0.004 });
    const lid = k.group([0, 0.075, -0.065]);
    lid.rotation.x = -1.1;
    k.box(0.2, 0.02, 0.13, C.woodDark, [0, 0, 0.065], { r: 0.008, parent: lid });
    k.box(0.17, 0.004, 0.1, '#E3EDF1', [0, 0.02, 0.065], { metalness: 0.5, roughness: 0.1, parent: lid });
    [[-0.05, C.honey], [0.03, C.porcelain], [0.06, C.lilac]].forEach(([x, c]) => k.ball(0.012, c, [x, 0.078, 0.02], { metalness: 0.4, roughness: 0.3 }));
  },
  perfume_set(k) {
    k.box(0.26, 0.012, 0.14, C.honey, [0, 0, 0], { r: 0.006, metalness: 0.5, roughness: 0.3 });
    [[-0.07, 0.035, 0.1, C.blush], [0.02, 0.028, 0.13, C.lilac], [0.09, 0.022, 0.08, C.honey]].forEach(([x, r, h, c]) => {
      k.cyl(r, r, h, c, [x, 0.012, 0], { opacity: 0.75, roughness: 0.1 });
      k.cyl(r * 0.45, r * 0.45, 0.025, C.honey, [x, 0.012 + h, 0], { metalness: 0.6, roughness: 0.3 });
    });
  },
  diffuser(k) {
    k.cyl(0.05, 0.06, 0.1, C.porcelain, [0, 0, 0], { seg: 24, roughness: 0.3 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.rod([Math.sin(a) * 0.01, 0.09, Math.cos(a) * 0.01], [Math.sin(a) * 0.07, 0.32, Math.cos(a) * 0.07], 0.003, C.woodDark); }
    k.ball(0.02, C.lilac, [0.07, 0, 0.05], { sy: 0.5 });
  },
  alarm_clock(k) {
    k.cyl(0.055, 0.055, 0.04, C.mist, [0, 0.025, 0], { rx: Math.PI / 2, seg: 24 });
    k.cyl(0.045, 0.045, 0.004, C.porcelain, [0, 0.035, 0.022], { rx: Math.PI / 2, seg: 24 });
    k.box(0.004, 0.035, 0.003, C.dark, [0, 0.08, 0.026], { r: 0.001 });
    k.box(0.025, 0.004, 0.003, C.dark, [0.012, 0.079, 0.026], { r: 0.001 });
    [-1, 1].forEach((s) => { k.ball(0.022, C.honey, [s * 0.038, 0.115, 0], { metalness: 0.4, roughness: 0.3 }); k.rod([s * 0.03, 0, 0], [s * 0.045, 0.02, 0], 0.004, C.dark); });
  },
};

/* ══ SPA DAY ══════════════════════════════════════════════ */
const spa = {
  towel_ladder(k) {
    const g = k.group([0, 0, -0.08]);
    g.rotation.x = -0.18;
    [-0.22, 0.22].forEach((x) => k.box(0.035, 1.55, 0.035, C.wood, [x, 0, 0], { r: 0.01, parent: g }));
    [0.35, 0.7, 1.05, 1.4].forEach((y) => k.box(0.44, 0.025, 0.025, C.wood, [0, y, 0], { r: 0.008, parent: g }));
    k.box(0.38, 0.4, 0.03, C.porcelain, [0, 0.98, 0.03], { r: 0.012, parent: g });
    k.box(0.36, 0.3, 0.03, C.mist, [0, 0.42, 0.03], { r: 0.012, parent: g });
    k.box(0.36, 0.02, 0.035, C.blush, [0, 1.2, 0.035], { r: 0.006, parent: g });
  },
  wall_cabinet(k) {
    k.box(0.5, 0.6, 0.16, C.porcelain, [0, -0.6, 0.08], { r: 0.03 });
    k.box(0.44, 0.54, 0.01, '#E3EDF1', [0, -0.57, 0.165], { r: 0.02, metalness: 0.5, roughness: 0.1 });
    k.box(0.015, 0.08, 0.02, C.chrome, [0.18, -0.34, 0.17], CHROME);
    k.box(0.5, 0.02, 0.16, C.porcelain, [0, -0.68, 0.08], { r: 0.008 });
    [[-0.15, C.rose], [-0.05, C.mist], [0.08, C.honey]].forEach(([x, c]) => k.cyl(0.022, 0.022, 0.08, c, [x, -0.66, 0.12]));
  },
  hamper(k) {
    k.cyl(0.21, 0.19, 0.55, '#D9C9A3', [0, 0, 0], { seg: 24 });
    for (let y = 0.05; y < 0.55; y += 0.07) k.cyl(0.212, 0.212, 0.012, '#C8B488', [0, y, 0], { seg: 24 });
    k.cyl(0.22, 0.22, 0.04, C.honey, [0, 0.55, 0], { seg: 24 });
    k.ball(0.025, C.cocoa, [0, 0.59, 0]);
  },
  bath_stool(k) {
    [[-0.15, -0.1], [0.15, -0.1], [-0.15, 0.1], [0.15, 0.1]].forEach(([x, z]) => k.cyl(0.018, 0.018, 0.38, C.wood, [x, 0, z]));
    k.box(0.4, 0.03, 0.28, C.wood, [0, 0.38, 0], { r: 0.01 });
    k.box(0.28, 0.05, 0.2, C.porcelain, [0, 0.41, 0], { r: 0.02 });
    k.box(0.26, 0.05, 0.19, C.mist, [0.01, 0.46, 0], { r: 0.02, ry: 0.08 });
    k.box(0.08, 0.03, 0.05, C.blush, [0.0, 0.51, 0], { r: 0.012 });
  },
  round_mirror(k) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 12, 48), new THREE.MeshStandardMaterial({ color: '#C9A877', roughness: 0.9 }));
    ring.position.set(0, -0.35, 0.04);
    k.add(ring);
    k.cyl(0.29, 0.29, 0.01, '#E3EDF1', [0, -0.35, 0.03], { rx: Math.PI / 2, seg: 48, metalness: 0.5, roughness: 0.1 });
    k.box(0.04, 0.2, 0.004, '#FFFFFF', [-0.1, -0.4, 0.04], { r: 0.002, rz: 0.6, opacity: 0.55 });
  },
};

/* ══ LOUNGE ═══════════════════════════════════════════════ */
const lounge = {
  bean_bag(k) {
    k.ball(0.42, C.honey, [0, 0, 0], { sy: 0.62, roughness: 1 });
    k.ball(0.3, '#E9DBB3', [0, 0.18, -0.12], { sy: 0.85, roughness: 1 });
    k.ball(0.06, '#D8C38E', [0, 0.47, 0.1], { sy: 0.4 });
  },
  pouf(k) {
    k.cyl(0.25, 0.25, 0.36, C.oat, [0, 0, 0], { seg: 24, roughness: 1 });
    for (let i = 0; i < 12; i++) k.box(0.02, 0.34, 0.02, '#E6DCCB', [Math.sin((i / 12) * TAU) * 0.248, 0.01, Math.cos((i / 12) * TAU) * 0.248], { r: 0.008 });
    k.ball(0.25, C.oat, [0, 0.27, 0], { sy: 0.2, roughness: 1 });
    k.ball(0.03, C.rose, [0, 0.36, 0], { sy: 0.6 });
  },
  arc_lamp(k) {
    k.cyl(0.18, 0.2, 0.05, C.porcelain, [0, 0, 0], { roughness: 0.3 });
    const pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([Math.sin(t * Math.PI * 0.62) * 0.55, 0.05 + Math.sin(t * Math.PI * 0.55) * 1.75, 0]); }
    for (let i = 0; i < pts.length - 1; i++) k.rod(pts[i], pts[i + 1], 0.012, C.dark);
    const end = pts[pts.length - 1];
    // an open dome shade with the bulb showing underneath
    k.cyl(0.05, 0.19, 0.16, C.dark, [end[0], end[1] - 0.2, 0], { side: THREE.DoubleSide, seg: 28 });
    k.ball(0.075, '#FFF3DC', [end[0], end[1] - 0.24, 0], { emissive: '#FFE2B0', emissiveIntensity: 0.9, name: 'glow' });
  },
  low_bookcase(k) {
    k.box(1.2, 0.62, 0.32, C.wood, [0, 0, 0], { r: 0.02 });
    k.box(1.12, 0.5, 0.28, '#B9946A', [0, 0.05, 0.03], { r: 0.01 });
    k.box(1.12, 0.025, 0.28, C.wood, [0, 0.3, 0.03]);
    books(k, -0.54, 0.1, 0.06, 0.03, 0.22, 3);
    books(k, -0.1, 0.54, 0.325, 0.03, 0.22, 9);
    k.ball(0.09, C.mist, [0.4, 0.05, 0.03], { sy: 1.1 });
  },
  wall_shelf(k) {
    k.box(0.9, 0.04, 0.22, C.wood, [0, -0.3, 0.11], { r: 0.012 });
    books(k, -0.42, -0.1, -0.26, 0.1, 0.16, 5);
    k.cyl(0.045, 0.04, 0.08, C.porcelain, [0.08, -0.26, 0.1]);
    ring(k, 'round', 6, 0.05, C.leaf, [0.08, -0.19, 0.1], { tilt: 0.9 });
    k.box(0.12, 0.15, 0.015, C.honey, [0.3, -0.26, 0.05], { r: 0.006, rx: -0.12 });
    k.box(0.1, 0.12, 0.004, C.rose, [0.3, -0.24, 0.06], { r: 0.003, rx: -0.12 });
  },
  art_arches(k) {
    k.box(0.6, 0.78, 0.03, C.wood, [0, -0.78, 0.015], { r: 0.012 });
    k.box(0.54, 0.72, 0.01, C.oat, [0, -0.75, 0.032]);
    [[C.rose, 0.2, -0.48], [C.honey, 0.15, -0.48], [C.sage, 0.1, -0.48]].forEach(([c, r, y]) => k.cyl(r, r, 0.004, c, [0, y, 0.036 + (0.2 - r) * 0.01], { rx: Math.PI / 2, seg: 40 }));
    k.box(0.44, 0.2, 0.006, C.oat, [0, -0.72, 0.04]);
    k.ball(0.04, C.coral, [0.14, -0.36, 0.04], { sz: 0.1 });
  },
  art_waves(k) {
    k.box(0.8, 0.56, 0.03, C.porcelain, [0, -0.56, 0.015], { r: 0.012 });
    k.box(0.72, 0.48, 0.01, '#EEF3F5', [0, -0.52, 0.032]);
    [[C.mist, -0.42], [C.sage, -0.34], ['#9FB3BF', -0.26]].forEach(([c, y], i) => {
      for (let j = 0; j < 6; j++) k.ball(0.07, c, [-0.3 + j * 0.12, y - 0.2 + i * 0.02, 0.036], { sz: 0.05, sy: 0.5 });
    });
    k.ball(0.05, C.butter, [0.22, -0.2, 0.036], { sz: 0.1 });
  },
  side_table(k) {
    k.cyl(0.08, 0.12, 0.42, C.sage, [0, 0, 0], { seg: 24 });
    k.cyl(0.24, 0.24, 0.06, C.sage, [0, 0.42, 0], { seg: 32 });
    k.cyl(0.235, 0.235, 0.004, '#C4CFB6', [0, 0.48, 0], { seg: 32 });
  },
};

/* ══ KITCHEN CORNER ═══════════════════════════════════════ */
const kitchen = {
  bar_stool(k) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.rod([sx * 0.16, 0, sz * 0.16], [sx * 0.11, 0.62, sz * 0.11], 0.014, C.woodDark));
    k.cyl(0.13, 0.13, 0.015, C.woodDark, [0, 0.26, 0], { seg: 24 });
    k.cyl(0.18, 0.17, 0.05, C.wood, [0, 0.62, 0], { seg: 28 });
    k.cyl(0.165, 0.165, 0.025, C.sage, [0, 0.665, 0], { seg: 28 });
  },
  fruit_bowl(k) {
    k.cyl(0.13, 0.06, 0.07, C.porcelain, [0, 0, 0], { seg: 28 });
    [[-0.04, 0.03, C.coral, 0.04], [0.05, 0.02, '#E07A6A', 0.042], [0, -0.05, C.coral, 0.038], [0.02, 0.02, C.butter, 0.035]].forEach(([x, z, c, r], i) => k.ball(r, c, [x, 0.05 + (i === 3 ? 0.05 : 0), z]));
    k.cyl(0.022, 0.026, 0.17, C.butter, [-0.01, 0.07, 0.04], { rz: 1.45, ry: 0.5, seg: 10 });
  },
  kettle(k) {
    k.ball(0.09, C.mist, [0, 0, 0], { sy: 1.0 });
    k.cyl(0.04, 0.05, 0.04, C.mist, [0, 0.16, 0]);
    k.ball(0.018, C.dark, [0, 0.2, 0]);
    k.cyl(0.012, 0.018, 0.1, C.mist, [0.1, 0.07, 0], { rz: -0.9 });
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: C.dark }));
    handle.position.set(-0.05, 0.12, 0);
    handle.rotation.z = Math.PI / 2 + 0.3;
    k.add(handle);
  },
  coffee_machine(k) {
    k.box(0.22, 0.32, 0.24, C.porcelain, [0, 0, 0], { r: 0.03 });
    k.box(0.22, 0.04, 0.24, C.dark, [0, 0.32, 0], { r: 0.015 });
    k.box(0.16, 0.12, 0.06, C.dark, [0, 0.15, 0.1], { r: 0.015 });
    k.box(0.14, 0.015, 0.1, C.chrome, [0, 0.02, 0.1], { ...CHROME, r: 0.006 });
    k.cyl(0.03, 0.025, 0.06, C.rose, [0, 0.035, 0.11]);
    k.ball(0.012, C.coral, [0.07, 0.27, 0.121], { emissive: C.coral, emissiveIntensity: 0.6 });
  },
  wall_clock(k) {
    k.cyl(0.2, 0.2, 0.04, C.wood, [0, -0.3, 0.02], { rx: Math.PI / 2, seg: 40 });
    k.cyl(0.18, 0.18, 0.006, C.porcelain, [0, -0.3, 0.043], { rx: Math.PI / 2, seg: 40 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      k.box(0.008, i % 3 ? 0.015 : 0.03, 0.003, C.dark, [Math.sin(a) * 0.15, -0.3 + Math.cos(a) * 0.15 - (i % 3 ? 0.0075 : 0.015), 0.048], { r: 0.001, rz: -a });
    }
    // hands turn with the real time (src/scene/ItemFx.jsx → ClockFx)
    const hour = k.group([0, -0.3, 0.05], { name: 'hand_hour' });
    k.box(0.012, 0.09, 0.004, C.dark, [0, 0, 0], { r: 0.002, parent: hour });
    const minute = k.group([0, -0.3, 0.054], { name: 'hand_minute' });
    k.box(0.008, 0.14, 0.004, C.dark, [0, 0, 0], { r: 0.002, parent: minute });
    const second = k.group([0, -0.3, 0.058], { name: 'hand_second' });
    k.box(0.003, 0.15, 0.002, C.coral, [0, -0.02, 0], { r: 0.001, parent: second });
    k.ball(0.012, C.dark, [0, -0.312, 0.058]);
  },
};

/* ══ STUDY NOOK ═══════════════════════════════════════════ */
const study = {
  globe(k) {
    k.cyl(0.07, 0.08, 0.02, C.woodDark, [0, 0, 0]);
    k.cyl(0.01, 0.01, 0.08, C.honey, [0, 0.02, 0], { metalness: 0.4 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.006, 8, 40, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: C.honey, metalness: 0.4, roughness: 0.4 }));
    ring.position.set(0, 0.2, 0);
    ring.rotation.set(0, 0, -0.4 - Math.PI * 0.15);
    k.add(ring);
    const g = k.group([0, 0.2, 0], { name: 'spinner' });
    g.rotation.z = 0.41;
    k.ball(0.1, '#9CC4D8', [0, -0.1, 0], { parent: g });
    [[0.4, 0.3, 0.05], [2.2, -0.2, 0.045], [3.9, 0.15, 0.04], [5.2, -0.35, 0.03]].forEach(([lon, lat, r]) => {
      k.ball(r, C.sage, [Math.sin(lon) * Math.cos(lat) * 0.085, Math.sin(lat) * 0.085 - r, Math.cos(lon) * Math.cos(lat) * 0.085], { sx: 1.2, parent: g });
    });
  },
  desk_lamp(k) {
    k.cyl(0.07, 0.075, 0.02, C.butter, [0, 0, 0]);
    k.rod([0, 0.02, 0], [0.05, 0.26, -0.02], 0.009, C.butter);
    k.rod([0.05, 0.26, -0.02], [0.0, 0.42, 0.06], 0.009, C.butter);
    k.ball(0.015, C.dark, [0.05, 0.245, -0.02]);
    k.cyl(0.035, 0.08, 0.1, C.butter, [0.0, 0.36, 0.08], { rx: 0.8 });
    k.ball(0.03, '#FFF3DC', [0.0, 0.36, 0.11], { emissive: '#FFE2B0', emissiveIntensity: 0.9, name: 'glow' });
  },
  string_lights(k) {
    const n = 13;
    let prev = null;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const p = [-0.7 + t * 1.4, -0.12 - Math.sin(t * Math.PI) * 0.16, 0.03];
      if (prev) k.rod(prev, p, 0.0025, C.dark);
      k.ball(0.02, ['#FFE7B3', '#FFD9C2', '#FFF1CC'][i % 3], [p[0], p[1] - 0.045, p[2]], { sy: 1.3, emissive: '#FFD9A0', emissiveIntensity: 0.9, name: 'glow' });
      prev = p;
    }
  },
  photo_frames(k) {
    [[-0.07, 0.13, 0.17, C.honey, C.mist, -0.08], [0.08, 0.1, 0.13, C.porcelain, C.rose, 0.12]].forEach(([x, w, h, frame, pic, ry]) => {
      k.box(w, h, 0.015, frame, [x, 0, 0], { r: 0.006, rx: -0.12, ry });
      k.box(w - 0.025, h - 0.025, 0.004, pic, [x, 0.012, 0.009], { r: 0.003, rx: -0.12, ry });
    });
  },
};

/** Every code-built collection piece by name (file: 'proc:<name>'). */
export const COLLECTION = { ...plants, ...bedroom, ...spa, ...lounge, ...kitchen, ...study };
