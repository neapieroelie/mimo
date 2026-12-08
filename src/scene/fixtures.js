// ⚠️ PLACEHOLDER ROOM BASICS — built in code from simple rounded shapes, in the
// Mimo palette, until Ava & Yoon model them (checklist E12). Each builder follows
// the team's furniture convention: origin = centre of the footprint on the floor,
// 1 unit = 1 m, front faces +Z, back against the wall at −Z. Wall items are
// centred on their hanging point and face +Z.
//
// An item uses one with `file: 'proc:<name>'` in src/config/assets.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const C = {
  porcelain: '#FFFDF8', oat: '#F7F2EB', linen: '#DED5C5', cocoa: '#75695C', dark: '#51483F',
  rose: '#D6B4B0', honey: '#E4D3A5', sage: '#B6C1A8', mist: '#B4C2CB', lilac: '#C6BCCB',
  chrome: '#C8CDD1', metal: '#8E8A86', wood: '#D2AE82', woodDark: '#A0805E', screen: '#353B42',
};

const mats = new Map();
function mat(color, o = {}) {
  const key = `${color}|${o.roughness}|${o.metalness}|${o.opacity}|${o.emissive}|${o.emissiveIntensity}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({
      color, roughness: o.roughness ?? 0.75, metalness: o.metalness ?? 0,
      transparent: o.opacity != null, opacity: o.opacity ?? 1, depthWrite: o.opacity == null,
      emissive: o.emissive ?? '#000000', emissiveIntensity: o.emissiveIntensity ?? 0,
    }));
  }
  return mats.get(key);
}
const CHROME = { metalness: 0.6, roughness: 0.3 };

const geos = new Map();
const geo = (key, make) => { if (!geos.has(key)) geos.set(key, make()); return geos.get(key); };
const rbox = (w, h, d, r) => geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))));
const cylG = (rt, rb, h) => geo(`c${rt},${rb},${h}`, () => new THREE.CylinderGeometry(rt, rb, h, 28));
const sphG = (r) => geo(`s${r}`, () => new THREE.SphereGeometry(r, 20, 14));

/** Small builder: y is the BOTTOM of each part, so stacking reads naturally. */
class Kit {
  constructor() { this.g = new THREE.Group(); }
  add(mesh) { mesh.castShadow = true; mesh.receiveShadow = true; this.g.add(mesh); return mesh; }
  box(w, h, d, color, [x, y, z], o = {}) {
    const m = this.add(new THREE.Mesh(rbox(w, h, d, o.r ?? 0.025), mat(color, o)));
    m.position.set(x, y + h / 2, z);
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    if (o.rx) m.rotation.x = o.rx;
    return m;
  }
  cyl(rt, rb, h, color, [x, y, z], o = {}) {
    const m = this.add(new THREE.Mesh(cylG(rt, rb, h), mat(color, o)));
    m.position.set(x, y + h / 2, z);
    if (o.sz) m.scale.z = o.sz;
    if (o.sx) m.scale.x = o.sx;
    if (o.rx) m.rotation.x = o.rx;
    if (o.rz) m.rotation.z = o.rz;
    return m;
  }
  ball(r, color, [x, y, z], o = {}) {
    const m = this.add(new THREE.Mesh(sphG(r), mat(color, o)));
    m.position.set(x, y + r, z);
    if (o.sy) m.scale.y = o.sy;
    return m;
  }
}

const BUILDERS = {
  /* ── Bathroom ─────────────────────────────────────── */
  shower(k) {
    k.box(0.94, 0.08, 0.94, C.porcelain, [0, 0, 0], { r: 0.03 });
    k.cyl(0.05, 0.05, 0.006, C.chrome, [0.1, 0.08, 0.1], CHROME);
    const glass = { opacity: 0.28, roughness: 0.1, metalness: 0.1 };
    k.box(0.46, 1.8, 0.02, '#D8E8EF', [0.23, 0.08, 0.46], { ...glass, r: 0.005 });
    k.box(0.02, 1.8, 0.92, '#D8E8EF', [0.46, 0.08, 0], { ...glass, r: 0.005 });
    k.cyl(0.012, 0.012, 1.8, C.chrome, [0.46, 0.08, 0.46], CHROME);
    k.cyl(0.012, 0.012, 1.8, C.chrome, [0.0, 0.08, 0.46], CHROME);
    k.box(0.02, 0.02, 0.94, C.chrome, [0.46, 1.86, 0], CHROME);
    k.cyl(0.016, 0.016, 1.72, C.chrome, [-0.3, 0.08, -0.43], CHROME);
    k.box(0.03, 0.03, 0.2, C.chrome, [-0.3, 1.78, -0.33], CHROME);
    k.cyl(0.1, 0.07, 0.04, C.chrome, [-0.3, 1.72, -0.23], CHROME);
    k.box(0.3, 0.025, 0.11, C.porcelain, [0.12, 1.0, -0.41]);
    [[C.rose, 0.03], [C.mist, 0.12], [C.honey, 0.21]].forEach(([c, x], i) => k.cyl(0.03, 0.03, 0.12 + i * 0.03, c, [x, 1.025, -0.41]));
  },
  toilet(k) {
    k.cyl(0.12, 0.15, 0.3, C.porcelain, [0, 0, 0.04]);
    k.cyl(0.2, 0.15, 0.13, C.porcelain, [0, 0.27, 0.07], { sz: 1.25 });
    k.cyl(0.21, 0.21, 0.03, C.porcelain, [0, 0.4, 0.07], { sz: 1.25 });
    k.cyl(0.2, 0.2, 0.025, C.mist, [0, 0.43, 0.07], { sz: 1.22 });
    k.box(0.42, 0.4, 0.18, C.porcelain, [0, 0.3, -0.3], { r: 0.04 });
    k.box(0.45, 0.04, 0.21, C.porcelain, [0, 0.7, -0.3], { r: 0.015 });
    k.cyl(0.03, 0.03, 0.015, C.chrome, [0, 0.74, -0.3], CHROME);
    // toilet roll on the side
    k.box(0.03, 0.03, 0.1, C.chrome, [0.33, 0.48, -0.22], CHROME);
    k.cyl(0.055, 0.055, 0.1, C.porcelain, [0.37, 0.39, -0.17], { rx: Math.PI / 2 });
  },
  sink(k) {
    const z = -0.22;
    k.box(0.78, 0.7, 0.5, C.mist, [0, 0, z], { r: 0.03 });
    [-0.19, 0.19].forEach((x) => {
      k.box(0.35, 0.54, 0.012, '#C9D4DB', [x, 0.08, z + 0.25], { r: 0.01 });
      k.ball(0.016, C.chrome, [x + (x < 0 ? 0.13 : -0.13), 0.45, z + 0.26], CHROME);
    });
    k.box(0.82, 0.06, 0.54, C.porcelain, [0, 0.7, z], { r: 0.02 });
    k.cyl(0.17, 0.17, 0.006, '#DCE7EC', [0, 0.76, z + 0.04], { sz: 0.75 });
    k.cyl(0.018, 0.018, 0.16, C.chrome, [0, 0.76, z - 0.2], CHROME);
    k.box(0.03, 0.03, 0.11, C.chrome, [0, 0.9, z - 0.15], CHROME);
    k.cyl(0.035, 0.035, 0.1, C.rose, [0.28, 0.76, z - 0.15]);
  },
  bathtub(k) {
    [[-0.78, -0.3], [0.78, -0.3], [-0.78, 0.3], [0.78, 0.3]].forEach(([x, z]) => k.ball(0.05, C.honey, [x, 0, z], { metalness: 0.3, roughness: 0.4 }));
    k.box(1.86, 0.56, 0.86, C.porcelain, [0, 0.06, 0], { r: 0.13 });
    k.box(1.6, 0.02, 0.6, '#C8DDE6', [0, 0.6, 0], { r: 0.01, roughness: 0.2 });
    [[-0.3, 0.1, 0.06], [-0.18, -0.12, 0.045], [0.35, 0.05, 0.055], [0.48, -0.15, 0.04], [0.1, 0.18, 0.035]].forEach(([x, z, r]) => k.ball(r, '#FFFFFF', [x, 0.59, z], { sy: 0.7 }));
    k.cyl(0.02, 0.02, 0.14, C.chrome, [-0.8, 0.6, -0.3], CHROME);
    k.box(0.12, 0.03, 0.03, C.chrome, [-0.75, 0.73, -0.3], CHROME);
  },
  mirror(k) {
    k.box(0.6, 0.76, 0.04, C.mist, [0, -0.38, 0.02], { r: 0.06 });
    k.box(0.5, 0.66, 0.01, '#E9F1F4', [0, -0.33, 0.045], { r: 0.04, metalness: 0.5, roughness: 0.12 });
    k.box(0.05, 0.3, 0.005, '#FFFFFF', [-0.12, -0.1, 0.052], { r: 0.002, rz: 0.5, opacity: 0.6 });
  },
  bathmat(k) {
    k.box(0.8, 0.02, 0.55, C.mist, [0, 0, 0], { r: 0.008, roughness: 1 });
    [-0.13, 0, 0.13].forEach((z) => k.box(0.8, 0.022, 0.04, C.porcelain, [0, 0, z], { r: 0.005, roughness: 1 }));
  },

  /* ── Kitchen ──────────────────────────────────────── */
  counter(k) { kitchenCabinet(k, 1.94, 4); k.box(0.3, 0.02, 0.2, C.woodDark, [-0.45, 0.85, -0.2]); jar(k, 0.55, -0.32, C.honey); jar(k, 0.7, -0.32, C.rose, 0.1); },
  kitchen_sink(k) {
    kitchenCabinet(k, 0.96, 2);
    k.box(0.52, 0.006, 0.34, C.chrome, [0, 0.85, -0.17], { ...CHROME, r: 0.002 });
    k.cyl(0.018, 0.018, 0.26, C.chrome, [0, 0.85, -0.42], CHROME);
    k.box(0.03, 0.03, 0.16, C.chrome, [0, 1.09, -0.36], CHROME);
  },
  stove(k) {
    const z = -0.18;
    k.box(0.94, 0.85, 0.6, C.porcelain, [0, 0, z], { r: 0.03 });
    k.box(0.62, 0.34, 0.012, C.screen, [0, 0.22, z + 0.3], { r: 0.02, roughness: 0.2 });
    k.box(0.6, 0.025, 0.03, C.chrome, [0, 0.62, z + 0.32], CHROME);
    k.box(0.92, 0.02, 0.58, '#5C5550', [0, 0.85, z], { r: 0.01, roughness: 0.3 });
    [[-0.2, -0.13], [0.2, -0.13], [-0.2, 0.13], [0.2, 0.13]].forEach(([x, dz]) => k.cyl(0.09, 0.09, 0.008, '#3A3430', [x, 0.87, z + dz]));
    [-0.3, -0.1, 0.1, 0.3].forEach((x) => k.cyl(0.025, 0.025, 0.02, C.dark, [x, 0.74, z + 0.31], { rx: Math.PI / 2 }));
    k.cyl(0.12, 0.11, 0.12, C.rose, [0.2, 0.878, z + 0.13]);
    k.cyl(0.125, 0.125, 0.015, C.rose, [0.2, 0.998, z + 0.13]);
    k.ball(0.02, C.dark, [0.2, 1.005, z + 0.13]);
  },
  fridge(k) {
    const z = -0.14;
    k.box(0.82, 1.75, 0.68, C.porcelain, [0, 0, z], { r: 0.08 });
    k.box(0.8, 0.012, 0.01, C.linen, [0, 1.15, z + 0.341]);
    k.box(0.03, 0.32, 0.035, C.chrome, [0.31, 1.25, z + 0.35], CHROME);
    k.box(0.03, 0.4, 0.035, C.chrome, [0.31, 0.65, z + 0.35], CHROME);
    k.box(0.08, 0.06, 0.01, C.honey, [-0.18, 1.42, z + 0.342]);
    k.box(0.06, 0.06, 0.01, C.rose, [-0.06, 1.33, z + 0.342], { rz: 0.2 });
    k.box(0.12, 0.15, 0.004, '#FFFFFF', [-0.15, 1.22, z + 0.341], { rz: -0.08 });
  },
  dining_table(k) {
    k.cyl(0.22, 0.24, 0.04, C.woodDark, [0, 0, 0]);
    k.cyl(0.05, 0.05, 0.66, C.woodDark, [0, 0.04, 0]);
    k.cyl(0.42, 0.42, 0.045, C.wood, [0, 0.7, 0]);
  },
  dining_chair(k) {
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([x, z]) => k.cyl(0.02, 0.02, 0.42, C.woodDark, [x, 0, z]));
    k.box(0.44, 0.05, 0.44, C.wood, [0, 0.42, 0]);
    k.box(0.38, 0.04, 0.38, C.sage, [0, 0.47, 0.01], { r: 0.015 });
    k.box(0.44, 0.38, 0.05, C.wood, [0, 0.47, -0.2]);
  },
  kitchen_shelf(k) {
    k.box(0.8, 0.04, 0.2, C.wood, [0, -0.12, 0.1]);
    [[-0.25, C.honey], [0, C.sage], [0.25, C.rose]].forEach(([x, c], i) => {
      k.cyl(0.06, 0.06, 0.14 + i * 0.02, '#F3F0EA', [x, -0.08, 0.1]);
      k.cyl(0.062, 0.062, 0.025, c, [x, 0.06 + i * 0.02, 0.1]);
    });
  },

  /* ── Living room ──────────────────────────────────── */
  sofa(k) { sofa(k, 1.9, '#A9B59A', [C.rose, C.porcelain]); },
  armchair(k) { sofa(k, 0.9, '#A9B59A', [C.honey]); },
  tv_stand(k) {
    const z = -0.22;
    [[-0.82, -0.36], [0.82, -0.36], [-0.82, -0.08], [0.82, -0.08]].forEach(([x, zz]) => k.cyl(0.02, 0.02, 0.06, C.woodDark, [x, 0, zz]));
    k.box(1.8, 0.42, 0.45, C.wood, [0, 0.06, z], { r: 0.03 });
    [-0.45, 0.45].forEach((x) => { k.box(0.84, 0.32, 0.012, '#DDBF96', [x, 0.11, z + 0.225]); k.box(0.12, 0.015, 0.02, C.woodDark, [x, 0.36, z + 0.235]); });
    k.box(0.3, 0.02, 0.15, C.dark, [0, 0.48, -0.3]);
    k.box(0.05, 0.1, 0.04, C.dark, [0, 0.5, -0.32]);
    k.box(1.15, 0.66, 0.05, C.screen, [0, 0.58, -0.32], { r: 0.02, roughness: 0.25 });
    k.box(1.08, 0.59, 0.005, '#4A5560', [0, 0.615, -0.294], { r: 0.01, emissive: '#B4C2CB', emissiveIntensity: 0.18, roughness: 0.2 });
  },
  low_table(k) {
    [[-0.33, -0.2], [0.33, -0.2], [-0.33, 0.2], [0.33, 0.2]].forEach(([x, z]) => k.cyl(0.025, 0.025, 0.36, C.woodDark, [x, 0, z]));
    k.box(0.82, 0.06, 0.56, C.wood, [0, 0.36, 0], { r: 0.03 });
  },
  floor_lamp(k) {
    k.cyl(0.15, 0.17, 0.03, C.dark, [0, 0, 0]);
    k.cyl(0.015, 0.015, 1.2, C.dark, [0, 0.03, 0]);
    k.cyl(0.13, 0.21, 0.26, '#FFF3DC', [0, 1.16, 0], { emissive: '#FFE2B0', emissiveIntensity: 0.55 });
  },
  living_rug(k) {
    k.box(1.8, 0.02, 1.5, C.honey, [0, 0, 0], { r: 0.008, roughness: 1 });
    k.box(1.55, 0.022, 1.25, C.oat, [0, 0, 0], { r: 0.008, roughness: 1 });
    k.box(1.3, 0.024, 1.0, '#EADCB8', [0, 0, 0], { r: 0.008, roughness: 1 });
  },

  /* ── Office ───────────────────────────────────────── */
  office_desk(k) {
    [[-0.88, -0.3], [0.88, -0.3], [-0.88, 0.3], [0.88, 0.3]].forEach(([x, z]) => k.cyl(0.025, 0.025, 0.7, C.metal, [x, 0, z], { metalness: 0.4, roughness: 0.4 }));
    k.box(1.9, 0.05, 0.72, C.porcelain, [0, 0.7, 0], { r: 0.02 });
    k.box(0.22, 0.015, 0.14, C.dark, [0, 0.75, -0.22]);
    k.box(0.04, 0.16, 0.03, C.dark, [0, 0.76, -0.24]);
    k.box(0.64, 0.4, 0.03, C.screen, [0, 0.86, -0.22], { r: 0.015, roughness: 0.25 });
    k.box(0.59, 0.35, 0.004, '#4A4555', [0, 0.885, -0.204], { r: 0.008, emissive: '#C6BCCB', emissiveIntensity: 0.25 });
    k.box(0.44, 0.015, 0.14, '#EDEAE6', [0, 0.75, 0.06], { r: 0.006 });
    k.ball(0.025, '#EDEAE6', [0.32, 0.75, 0.07], { sy: 0.6 });
    // little desk lamp + mug
    k.cyl(0.06, 0.065, 0.02, C.lilac, [0.72, 0.75, -0.22]);
    k.box(0.02, 0.3, 0.02, C.lilac, [0.72, 0.77, -0.22], { rz: -0.25 });
    k.cyl(0.04, 0.09, 0.08, C.lilac, [0.65, 1.02, -0.18], { emissive: '#FFE2B0', emissiveIntensity: 0.25 });
    k.cyl(0.04, 0.04, 0.09, C.rose, [-0.7, 0.75, -0.05]);
  },
  office_chair(k) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      k.box(0.03, 0.025, 0.25, C.dark, [Math.sin(a) * 0.12, 0.05, Math.cos(a) * 0.12], { ry: a });
      k.ball(0.025, C.dark, [Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24]);
    }
    k.cyl(0.028, 0.028, 0.34, C.chrome, [0, 0.07, 0], CHROME);
    k.box(0.48, 0.08, 0.46, C.lilac, [0, 0.41, 0], { r: 0.035 });
    k.box(0.46, 0.5, 0.07, C.lilac, [0, 0.5, -0.21], { r: 0.035 });
  },
  bookshelf(k) {
    const z = -0.3;
    k.box(0.86, 1.6, 0.02, '#DDBF96', [0, 0, -0.47]);
    [-0.43, 0.43].forEach((x) => k.box(0.04, 1.6, 0.34, C.wood, [x, 0, z]));
    [0, 0.4, 0.8, 1.2, 1.56].forEach((y) => k.box(0.86, 0.04, 0.34, C.wood, [0, y, z]));
    const colours = [C.rose, C.mist, C.honey, C.sage, C.lilac, C.cocoa, C.porcelain];
    [0.04, 0.44, 0.84, 1.24].forEach((y, row) => {
      let x = -0.38;
      let i = row * 3;
      while (x < 0.3 - row * 0.08) {
        const w = 0.05 + ((i * 7) % 4) * 0.012;
        const h = 0.24 + ((i * 5) % 5) * 0.025;
        k.box(w, h, 0.22, colours[i % colours.length], [x + w / 2, y, z + 0.02], { r: 0.006 });
        x += w + 0.008;
        i++;
      }
    });
  },
  drawers(k) {
    const z = -0.2;
    k.box(0.5, 0.68, 0.5, '#D8D0DB', [0, 0.02, z], { r: 0.03 });
    [0.08, 0.3, 0.52].forEach((y) => { k.box(0.44, 0.18, 0.01, '#E3DCE6', [0, y, z + 0.25], { r: 0.01 }); k.box(0.12, 0.02, 0.02, C.chrome, [0, y + 0.13, z + 0.26], CHROME); });
  },
  corkboard(k) {
    k.box(0.8, 0.56, 0.03, C.wood, [0, -0.28, 0.015], { r: 0.02 });
    k.box(0.72, 0.48, 0.01, '#C9A27A', [0, -0.24, 0.032], { roughness: 1 });
    [[-0.2, 0.08, C.honey, 0.1], [0.05, 0.12, C.rose, -0.08], [0.22, -0.05, C.mist, 0.05], [-0.12, -0.1, C.sage, -0.12], [0.2, 0.14, '#FFFFFF', 0.15]].forEach(([x, y, c, r]) => {
      k.box(0.14, 0.14, 0.004, c, [x, y - 0.07, 0.04], { rz: r, r: 0.002 });
      k.ball(0.012, C.rose, [x, y + 0.03, 0.044]);
    });
  },

  /* ── Bedroom ──────────────────────────────────────── */
  nightstand(k) {
    const z = -0.22;
    k.box(0.52, 0.5, 0.44, '#E9D6D2', [0, 0.02, z], { r: 0.04 });
    k.box(0.44, 0.18, 0.01, '#F2E5E2', [0, 0.26, z + 0.22], { r: 0.01 });
    k.ball(0.02, C.honey, [0, 0.33, z + 0.23], { metalness: 0.3 });
  },
  wardrobe(k) {
    const z = -0.2;
    [[-0.38, -0.4], [0.38, -0.4], [-0.38, 0.0], [0.38, 0.0]].forEach(([x, zz]) => k.cyl(0.025, 0.02, 0.05, C.woodDark, [x, 0, zz]));
    k.box(0.9, 1.75, 0.56, C.oat, [0, 0.05, z], { r: 0.04 });
    [-0.215, 0.215].forEach((x) => { k.box(0.4, 1.58, 0.012, '#EBDAD6', [x, 0.13, z + 0.28], { r: 0.02 }); k.ball(0.02, C.honey, [x + (x < 0 ? 0.15 : -0.15), 0.95, z + 0.29], { metalness: 0.3 }); });
    k.box(0.4, 0.22, 0.32, C.rose, [0.15, 1.8, z], { r: 0.03 });
  },
};

function kitchenCabinet(k, w, doors) {
  const z = -0.2;
  k.box(w, 0.8, 0.58, C.sage, [0, 0, z], { r: 0.025 });
  const dw = (w - 0.06) / doors;
  for (let i = 0; i < doors; i++) {
    const x = -w / 2 + 0.03 + dw * (i + 0.5);
    k.box(dw - 0.04, 0.6, 0.012, '#C7D0BB', [x, 0.1, z + 0.29], { r: 0.012 });
    k.box(0.1, 0.015, 0.02, C.chrome, [x, 0.62, z + 0.3], CHROME);
  }
  k.box(w + 0.04, 0.05, 0.62, '#F3EEE4', [0, 0.8, z], { r: 0.015 });
}
function jar(k, x, z, lid, h = 0.14) {
  k.cyl(0.05, 0.05, h, '#F3F0EA', [x, 0.85, z]);
  k.cyl(0.052, 0.052, 0.02, lid, [x, 0.85 + h, z]);
}
function sofa(k, w, color, pillows) {
  const light = new THREE.Color(color).offsetHSL(0, 0, 0.06).getStyle();
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.cyl(0.025, 0.02, 0.06, C.woodDark, [sx * (w / 2 - 0.1), 0, sz * 0.33]));
  k.box(w, 0.36, 0.86, color, [0, 0.06, 0], { r: 0.07 });
  k.box(w, 0.46, 0.22, color, [0, 0.36, -0.32], { r: 0.08 });
  [-1, 1].forEach((s) => k.box(0.2, 0.24, 0.86, color, [s * (w / 2 - 0.1), 0.36, 0], { r: 0.08 }));
  const seats = Math.max(1, Math.round((w - 0.4) / 0.75));
  const sw = (w - 0.4) / seats;
  for (let i = 0; i < seats; i++) k.box(sw - 0.02, 0.12, 0.6, light, [-w / 2 + 0.2 + sw * (i + 0.5), 0.42, 0.08], { r: 0.05 });
  pillows.forEach((c, i) => k.box(0.3, 0.28, 0.1, c, [(i % 2 ? 1 : -1) * (w / 2 - 0.42), 0.54, -0.17], { r: 0.06, rz: i % 2 ? -0.12 : 0.12 }));
}

const templates = new Map();
/** A fresh copy of a placeholder fixture (geometry and materials are shared). */
export function buildFixture(name) {
  if (!templates.has(name)) {
    const build = BUILDERS[name];
    if (!build) throw new Error(`No placeholder builder "${name}"`);
    const k = new Kit();
    build(k);
    k.g.name = `placeholder-${name}`;
    templates.set(name, k.g);
  }
  return templates.get(name).clone(true);
}

export const isProcedural = (file) => typeof file === 'string' && file.startsWith('proc:');
export const procName = (file) => file.slice(5);
export const FIXTURE_NAMES = Object.keys(BUILDERS);
