// Building blocks for furniture made in code (room basics in fixtures.js, the
// Mimo collection in collection.js). Convention: 1 unit = 1 m, origin = centre of
// the footprint on the floor, front faces +Z; wall items hang from their origin.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** The Mimo palette, plus a few material colours. */
export const C = {
  porcelain: '#FFFDF8', oat: '#F7F2EB', linen: '#DED5C5', cocoa: '#75695C', dark: '#51483F',
  rose: '#D6B4B0', honey: '#E4D3A5', sage: '#B6C1A8', mist: '#B4C2CB', lilac: '#C6BCCB',
  chrome: '#C8CDD1', metal: '#8E8A86', wood: '#D2AE82', woodDark: '#A0805E', screen: '#353B42',
  // plants
  leaf: '#7E9F74', leafDark: '#5F8158', leafLight: '#9DB88F', terracotta: '#C98B6B', soil: '#6B5040',
  petal: '#F4E6EC', blush: '#E8B4BE', butter: '#F2D98B', coral: '#F08A5D',
};
export const CHROME = { metalness: 0.6, roughness: 0.3 };

const mats = new Map();
export function mat(color, o = {}) {
  const key = `${color}|${o.roughness}|${o.metalness}|${o.opacity}|${o.emissive}|${o.emissiveIntensity}|${o.side}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({
      color, roughness: o.roughness ?? 0.75, metalness: o.metalness ?? 0,
      transparent: o.opacity != null, opacity: o.opacity ?? 1, depthWrite: o.opacity == null,
      emissive: o.emissive ?? '#000000', emissiveIntensity: o.emissiveIntensity ?? 0,
      side: o.side ?? THREE.FrontSide,
    }));
  }
  return mats.get(key);
}

const geos = new Map();
export const geo = (key, make) => { if (!geos.has(key)) geos.set(key, make()); return geos.get(key); };
export const rbox = (w, h, d, r) => geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))));
export const cylG = (rt, rb, h, seg = 28) => geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
export const sphG = (r) => geo(`s${r}`, () => new THREE.SphereGeometry(r, 20, 14));

/** A flat leaf (pointed oval), lying in the XY plane, base at the origin, tip up +Y. */
const leafG = (kind) => geo(`leaf-${kind}`, () => {
  const s = new THREE.Shape();
  if (kind === 'monstera') {
    // a big heart-shaped leaf with the classic splits
    s.moveTo(0, 0);
    s.bezierCurveTo(-0.6, 0.05, -0.55, 0.75, 0, 1);
    s.bezierCurveTo(0.55, 0.75, 0.6, 0.05, 0, 0);
    [[0.25, 0.35], [0.45, 0.55], [0.65, 0.72]].forEach(([y, len]) => {
      [-1, 1].forEach((side) => {
        const h = new THREE.Path();
        const x0 = side * 0.08;
        h.moveTo(x0, y); h.lineTo(side * len * 0.62, y + 0.02); h.lineTo(side * len * 0.62, y + 0.07); h.lineTo(x0, y + 0.06); h.lineTo(x0, y);
        s.holes.push(h);
      });
    });
  } else if (kind === 'blade') {
    // long and narrow (snake plant)
    s.moveTo(-0.12, 0); s.quadraticCurveTo(-0.16, 0.6, 0, 1); s.quadraticCurveTo(0.16, 0.6, 0.12, 0); s.lineTo(-0.12, 0);
  } else if (kind === 'round') {
    s.moveTo(0, 0); s.bezierCurveTo(-0.55, 0.15, -0.45, 0.95, 0, 1); s.bezierCurveTo(0.45, 0.95, 0.55, 0.15, 0, 0);
  } else if (kind === 'petal') {
    s.moveTo(0, 0); s.bezierCurveTo(-0.45, 0.3, -0.35, 0.95, 0, 1); s.bezierCurveTo(0.35, 0.95, 0.45, 0.3, 0, 0);
  } else {
    // 'oval': an ordinary leaf
    s.moveTo(0, 0); s.bezierCurveTo(-0.35, 0.25, -0.3, 0.8, 0, 1); s.bezierCurveTo(0.3, 0.8, 0.35, 0.25, 0, 0);
  }
  return new THREE.ShapeGeometry(s, 10);
});

/** Small builder: y is the BOTTOM of each part (boxes, cylinders, balls), so stacking reads naturally. */
export class Kit {
  constructor() { this.g = new THREE.Group(); }
  add(mesh, o = {}) {
    mesh.castShadow = o.shadow ?? true; mesh.receiveShadow = true;
    if (o.name) mesh.name = o.name;
    (o.parent || this.g).add(mesh);
    return mesh;
  }
  box(w, h, d, color, [x, y, z], o = {}) {
    const m = this.add(new THREE.Mesh(rbox(w, h, d, o.r ?? 0.025), mat(color, o)), o);
    m.position.set(x, y + h / 2, z);
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    if (o.rx) m.rotation.x = o.rx;
    return m;
  }
  cyl(rt, rb, h, color, [x, y, z], o = {}) {
    const m = this.add(new THREE.Mesh(cylG(rt, rb, h, o.seg), mat(color, o)), o);
    m.position.set(x, y + h / 2, z);
    if (o.sz) m.scale.z = o.sz;
    if (o.sx) m.scale.x = o.sx;
    if (o.rx) m.rotation.x = o.rx;
    if (o.rz) m.rotation.z = o.rz;
    if (o.ry) m.rotation.y = o.ry;
    return m;
  }
  ball(r, color, [x, y, z], o = {}) {
    const m = this.add(new THREE.Mesh(sphG(r), mat(color, o)), o);
    m.position.set(x, y + r * (o.sy ?? 1), z);
    if (o.sy) m.scale.y = o.sy;
    if (o.sx) m.scale.x = o.sx;
    if (o.sz) m.scale.z = o.sz;
    return m;
  }
  /** A thin rod between two points (stems, legs, frames). */
  rod(a, b, r, color, o = {}) {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const m = this.add(new THREE.Mesh(cylG(r, r, 1, 10), mat(color, o)), o);
    m.scale.y = len;
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    return m;
  }
  /**
   * A leaf (or petal) growing from `at`: `size` long, pointing along yaw (around Y)
   * and tilted out from upright by `tilt` (radians), with a little curl.
   */
  leaf(kind, size, color, at, { yaw = 0, tilt = 0.6, roll = 0, width = 1, ...o } = {}) {
    const m = this.add(new THREE.Mesh(leafG(kind), mat(color, { ...o, side: THREE.DoubleSide, roughness: o.roughness ?? 0.65 })), { ...o, shadow: o.shadow ?? true });
    m.scale.set(size * width, size, size);
    m.position.set(...at);
    m.rotation.set(0, 0, 0);
    m.rotateY(yaw);
    m.rotateX(tilt);
    m.rotateY(roll);
    return m;
  }
  /** A group to build a sub-part in (e.g. a lamp head that tilts). */
  group([x, y, z] = [0, 0, 0], o = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (o.name) g.name = o.name;
    if (o.ry) g.rotation.y = o.ry;
    (o.parent || this.g).add(g);
    return g;
  }
}
