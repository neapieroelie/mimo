// Applies the player's look to a rigged character (see autoRig.js): skin tone and
// hair colour are recoloured in the avatar's shader (its texture has just two
// painted colours), extra hair styles, glasses and freckles are built from simple
// shapes and hung on the head bone so they move with it.
import * as THREE from 'three';
import { JOINTS } from './autoRig.js';
import { SKIN_TONES, HAIR_COLORS, DEFAULT_LOOK, lookColor } from '../config/look.js';

// the avatar texture's own colours
const SKIN_FROM = new THREE.Color('#F5DBCA');
const HAIR_FROM = new THREE.Color('#523F34');

/** Give the avatar body its own material with skin / hair recolouring. Returns the uniforms. */
function recolourable(mesh) {
  if (mesh.userData.look) return mesh.userData.look;
  const m = mesh.material.clone();
  const u = {
    uSkin: { value: SKIN_FROM.clone() }, uSkinFrom: { value: SKIN_FROM },
    uHair: { value: HAIR_FROM.clone() }, uHairFrom: { value: HAIR_FROM },
    uHideHair: { value: 0 },
  };
  hairCapOf(mesh);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aHairCap; varying float vHairCap;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHairCap = aHairCap;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSkin; uniform vec3 uSkinFrom; uniform vec3 uHair; uniform vec3 uHairFrom; uniform float uHideHair; varying float vHairCap;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (uHideHair > 0.5 && vHairCap > 0.5) discard; // the avatar's own hair, when another style is on
        {
          // light texels are skin, dark ones hair; keep the painted shading by scaling
          float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          float isSkin = smoothstep(0.12, 0.38, lum);
          vec3 skinK = uSkin / max(uSkinFrom, vec3(0.001));
          vec3 hairK = uHair / max(uHairFrom, vec3(0.001));
          vec3 painted = diffuseColor.rgb * mix(hairK, skinK, isSkin);
          // with its own hair hidden, the painted hair and its dark jagged outline on the
          // scalp become plain skin, so the head is one smooth colour under any style
          // (a stricter test here, so the soft edge of the outline goes too)
          vec3 bare = mix(uSkin, diffuseColor.rgb * skinK, smoothstep(0.5, 0.68, lum));
          diffuseColor.rgb = mix(painted, bare, uHideHair);
        }`);
  };
  m.customProgramCacheKey = () => 'mimo-avatar-look-3';
  mesh.material = m;
  mesh.userData.look = u;
  return u;
}

/* ── hair styles ─────────────────────────────────────────
 * The avatar's own painted hair is low-poly and jagged, so it is always hidden
 * (see hairCapOf) and every style, "Short" included, is one smooth piece fitted to the head underneath: a measured ellipsoid (skull
 * centre 0, 0.793, 0.005; radii 0.189 / 0.178 / 0.189). Coordinates are
 * character space; onHead() moves the result under the head bone.
 *
 * A hair piece is described per direction around the head (phi: 0 = front, +x =
 * the character's left) by how far down it reaches (`bottom`, a y level) and how
 * thick it is. Below the widest part of the head it hangs straight down instead
 * of following the skull, so bobs and long hair fall like hair.
 */
const SK = { c: new THREE.Vector3(0, 0.793, 0.005), rx: 0.189, ry: 0.178, rz: 0.189 };
const TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixf = (a, b, t) => a + (b - a) * t;
/** angle from the front, 0 … π */
const away = (phi) => Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi)));

/** distance down the head (radians over the crown, then straight down) for a y level */
const sOfY = (y) => (y >= SK.c.y ? Math.acos(Math.min(1, (y - SK.c.y) / SK.ry)) : Math.PI / 2 + (SK.c.y - y) / SK.ry);
function headPoint(s, phi, off, out = new THREE.Vector3()) {
  const sp = Math.sin(phi), cp = Math.cos(phi);
  if (s <= Math.PI / 2) {
    const ss = Math.sin(s);
    return out.set(SK.c.x + ss * sp * (SK.rx + off), SK.c.y + Math.cos(s) * (SK.ry + off), SK.c.z + ss * cp * (SK.rz + off));
  }
  return out.set(SK.c.x + sp * (SK.rx + off), SK.c.y - (s - Math.PI / 2) * SK.ry, SK.c.z + cp * (SK.rz + off));
}

/**
 * One closed hair mass: an outer surface, an inner one just inside the head, and the edge between.
 * bottom(phi) → lowest y; thick(s, phi, k) → outward offset (k = 0 at the crown … 1 at the edge).
 */
function hairMass({ bottom, thick, nu = 160, nv = 42 }) {
  const pos = [], uv = [], idx = [];
  const p = new THREE.Vector3();
  const ring = nu + 1;
  const push = (v, u, w) => { pos.push(v.x, v.y, v.z); uv.push(u, w); };
  for (let layer = 0; layer < 2; layer++) {
    for (let j = 0; j <= nv; j++) {
      const k = j / nv;
      for (let i = 0; i <= nu; i++) {
        const phi = (i / nu) * TAU;
        const s = sOfY(bottom(phi)) * k;
        // the rim rounds off instead of ending in a hard lip
        const off = layer === 0 ? thick(s, phi, k) * (1 - 0.6 * sm(0.88, 1, k)) : -0.006;
        push(headPoint(s, phi, off, p), (i / nu) * 6, k);
      }
    }
  }
  const at = (layer, j, i) => layer * (nv + 1) * ring + j * ring + i;
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = at(0, j, i), b = at(0, j, i + 1), c = at(0, j + 1, i), d = at(0, j + 1, i + 1);
      idx.push(a, c, b, b, c, d); // outer, facing out
      const a2 = at(1, j, i), b2 = at(1, j, i + 1), c2 = at(1, j + 1, i), d2 = at(1, j + 1, i + 1);
      idx.push(a2, b2, c2, b2, d2, c2); // inner, facing in
    }
  }
  // the edge: outer bottom ring → inner bottom ring
  for (let i = 0; i < nu; i++) {
    const a = at(0, nv, i), b = at(0, nv, i + 1), c = at(1, nv, i), d = at(1, nv, i + 1);
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  smoothSeam(g, nu, nv);
  return g;
}
/** the 0 / 2π columns are separate vertices (for the strand texture); give them one normal */
function smoothSeam(g, nu, nv) {
  const n = g.attributes.normal;
  const ring = nu + 1;
  for (let layer = 0; layer < 2; layer++) {
    for (let j = 0; j <= nv; j++) {
      const a = layer * (nv + 1) * ring + j * ring, b = a + nu;
      const v = new THREE.Vector3().fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
    }
  }
}

/** A tube that narrows (r0 → r1) along a curve; `lumps` makes braid bumps. */
function taperedTube(points, r0, r1, { lumps = 0, segs = 48, radial = 14 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const centre = curve.getPointAt(t);
    let r = mixf(r0, r1, Math.pow(t, 1.4));
    if (lumps) r *= 1 + lumps * (Math.abs(Math.sin(t * Math.PI * 9)) - 0.5);
    if (t > 0.94) r *= Math.max(0.35, 1 - (t - 0.94) * 9); // a soft rounded tip
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(centre).multiplyScalar(r).add(centre);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

// soft strands running down the hair
let strandTex = null;
function strands() {
  if (strandTex || typeof document === 'undefined') return strandTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 8;
  const x = c.getContext('2d');
  x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, 256, 8);
  for (let i = 0; i < 256; i += 1) {
    const v = 222 + Math.round((Math.sin(i * 0.9) * 0.5 + Math.sin(i * 0.23 + 1) * 0.5) * 12 + (Math.sin(i * 7.31) * 0.5) * 6); // gentle sheen, no grain
    x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 1, 8);
  }
  strandTex = new THREE.CanvasTexture(c);
  strandTex.wrapS = strandTex.wrapT = THREE.RepeatWrapping;
  strandTex.colorSpace = THREE.SRGBColorSpace;
  return strandTex;
}
const hairMats = new Map();
const hairMat = (color) => {
  if (!hairMats.has(color)) hairMats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.6, map: strands() }));
  return hairMats.get(color);
};
const tieMat = new THREE.MeshStandardMaterial({ color: '#D6B4B0', roughness: 0.6 });

function add(g, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  g.add(m);
  return m;
}
/** a point on the head surface (for buns, ties, where a braid starts) */
const onSkull = (yDeg, phiDeg, off = 0) => headPoint((yDeg * Math.PI) / 180, (phiDeg * Math.PI) / 180, off);

// hairlines. A soft pointed fringe over the forehead (like the original hair's clumps)
// soft rounded scallops (no sharp points)
const fringe = (phi, y = 0.86, dip = 0.016, clumps = 4.5) => y - dip * (0.5 - 0.5 * Math.cos(phi * clumps * 2));
/** fringe in front, `side` above the ears, `back` at the nape, blended round the head */
const hairline = ({ front = 0.86, side = 0.8, back = 0.68, frontTo = 0.7, sideTo = 1.9 } = {}) => (phi) => {
  const a = away(phi);
  const f = fringe(phi, front);
  if (a < frontTo) return f;
  if (a < sideTo) return mixf(f, side, sm(frontTo, frontTo + 0.35, a));
  return mixf(side, back, sm(sideTo, Math.PI, a));
};
/** a little fuller at the crown, thinner towards the edge, with soft clumps */
const volume = (top = 0.024, edge = 0.012, clump = 0.0012) => (s, phi, k) => mixf(top, edge, sm(0.25, 1, k)) + clump * Math.sin(phi * 16) * sm(0.3, 1, k);

const STYLES = {
  short(g, mat) {
    // the original's short cut, rebuilt smooth: a soft fringe, tidy sides and a little tuft on top
    add(g, hairMass({ bottom: hairline({ front: 0.855, side: 0.765, back: 0.68, frontTo: 0.8, sideTo: 1.8 }), thick: volume(0.032, 0.017) }), mat);
    const root = onSkull(12, 165, 0.02);
    add(g, taperedTube([
      root,
      root.clone().add(new THREE.Vector3(0, 0.022, -0.004)),
      root.clone().add(new THREE.Vector3(0.006, 0.038, 0.01)),
      root.clone().add(new THREE.Vector3(0.012, 0.04, 0.026)),
    ], 0.02, 0.009, { segs: 24, radial: 14 }), mat);
  },
  bald: () => {},
  bob(g, mat) {
    // chin-length all round with a fringe, flicking out a touch at the ends
    add(g, hairMass({
      bottom: (phi) => { const a = away(phi); return a < 0.95 ? mixf(fringe(phi), 0.64, sm(0.6, 0.95, a)) : 0.64 - 0.015 * sm(2.2, Math.PI, a); },
      thick: (s, phi, k) => volume(0.026, 0.016)(s, phi, k) + 0.016 * sm(0.8, 1, k) * sm(0.8, 1.2, away(phi)),
    }), mat);
  },
  long(g, mat) {
    // past the shoulders at the back, framing the face at the sides
    add(g, hairMass({
      bottom: (phi) => { const a = away(phi); return a < 1.0 ? mixf(fringe(phi), 0.52, sm(0.62, 1.0, a)) : mixf(0.52, 0.36, sm(1.2, 2.4, a)); },
      thick: (s, phi, k) => volume(0.026, 0.02)(s, phi, k) + 0.022 * sm(0.55, 1, k) * sm(0.9, 1.3, away(phi)),
      nv: 44,
    }), mat);
  },
  ponytail(g, mat) {
    add(g, hairMass({ bottom: hairline({ front: 0.87, back: 0.7 }), thick: volume(0.016, 0.009) }), mat);
    const tie = onSkull(52, 180, 0.012);
    const t = add(g, new THREE.TorusGeometry(0.032, 0.012, 10, 24), tieMat);
    t.position.copy(tie); t.rotation.x = 0.7;
    add(g, taperedTube([
      tie.clone().add(new THREE.Vector3(0, 0.0, -0.01)),
      tie.clone().add(new THREE.Vector3(0, 0.02, -0.09)),
      tie.clone().add(new THREE.Vector3(0, -0.1, -0.13)),
      tie.clone().add(new THREE.Vector3(0.01, -0.24, -0.1)),
      tie.clone().add(new THREE.Vector3(-0.01, -0.33, -0.06)),
    ], 0.05, 0.016), mat);
  },
  buns(g, mat) {
    add(g, hairMass({ bottom: hairline({ front: 0.87, back: 0.7 }), thick: volume(0.016, 0.009) }), mat);
    [-1, 1].forEach((side) => {
      const at = onSkull(34, side * 68, 0.035);
      const bun = add(g, new THREE.SphereGeometry(0.074, 28, 20), mat);
      bun.position.copy(at); bun.scale.set(1, 0.92, 1);
      const tie = add(g, new THREE.TorusGeometry(0.05, 0.011, 10, 24), tieMat);
      tie.position.copy(onSkull(34, side * 68, -0.005).lerp(at, 0.5));
      tie.lookAt(at.clone().multiplyScalar(2).sub(SK.c));
    });
  },
  curls(g, mat) {
    // a soft round cloud of curls
    add(g, hairMass({
      bottom: (phi) => { const a = away(phi); return a < 0.75 ? fringe(phi, 0.865, 0.03, 6) : mixf(fringe(phi, 0.865, 0.03, 6), 0.66, sm(0.75, 1.5, a)); },
      thick: (s, phi, k) => {
        const lumps = Math.sin(phi * 11 + s * 3) * Math.sin(s * 13 + phi * 2) * 0.5 + 0.5;
        return mixf(0.07, 0.03, sm(0.2, 1, k)) + 0.022 * lumps * (1 - 0.6 * k);
      },
      nv: 40,
    }), mat);
  },
  braids(g, mat) {
    add(g, hairMass({ bottom: hairline({ front: 0.87, side: 0.79, back: 0.69 }), thick: volume(0.016, 0.009) }), mat);
    [-1, 1].forEach((side) => {
      const from = onSkull(112, side * 118, 0.004);
      const pts = [
        from,
        new THREE.Vector3(side * 0.17, 0.66, -0.1),
        new THREE.Vector3(side * 0.185, 0.56, -0.13),
        new THREE.Vector3(side * 0.18, 0.46, -0.12),
        new THREE.Vector3(side * 0.165, 0.39, -0.1),
      ];
      add(g, taperedTube(pts, 0.036, 0.024, { lumps: 0.32, segs: 72 }), mat);
      const tie = add(g, new THREE.TorusGeometry(0.02, 0.008, 8, 18), tieMat);
      tie.position.set(side * 0.166, 0.395, -0.1); tie.rotation.x = Math.PI / 2;
    });
  },
};

function buildHair(style, color) {
  const g = new THREE.Group();
  g.name = 'look-hair';
  const build = STYLES[style];
  if (build) build(g, hairMat(color));
  return g;
}

/**
 * Which vertices of the avatar body are its own hair: the parts of the mesh
 * (connected pieces) whose texture is mostly the hair colour. Worked out once.
 */
function hairCapOf(mesh) {
  const geo = mesh.geometry;
  if (geo.attributes.aHairCap) return;
  const n = geo.attributes.position.count;
  const flag = new Float32Array(n);
  const img = mesh.material.map?.image;
  const index = geo.index?.array;
  if (img && index && typeof document !== 'undefined') {
    const W = 256, H = 256;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, W, H);
    const px = ctx.getImageData(0, 0, W, H).data;
    const uv = geo.attributes.uv;
    const flipY = mesh.material.map.flipY;
    const lumAt = (u, v) => {
      const x = Math.min(W - 1, Math.max(0, Math.floor(u * W)));
      const y = Math.min(H - 1, Math.max(0, Math.floor((flipY ? 1 - v : v) * H)));
      const i = (y * W + x) * 4;
      return (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    };
    // connected pieces
    const parent = Int32Array.from({ length: n }, (_, i) => i);
    const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    for (let t = 0; t < index.length; t += 3) { parent[find(index[t])] = find(index[t + 1]); parent[find(index[t + 1])] = find(index[t + 2]); }
    const hair = new Map(), all = new Map();
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t], b = index[t + 1], d = index[t + 2];
      const l = lumAt((uv.getX(a) + uv.getX(b) + uv.getX(d)) / 3, (uv.getY(a) + uv.getY(b) + uv.getY(d)) / 3);
      const r = find(a);
      all.set(r, (all.get(r) || 0) + 1);
      if (l > 0.12 && l < 0.5) hair.set(r, (hair.get(r) || 0) + 1);
    }
    for (let i = 0; i < n; i++) { const r = find(i); if ((hair.get(r) || 0) / (all.get(r) || 1) > 0.5) flag[i] = 1; }
  }
  geo.setAttribute('aHairCap', new THREE.BufferAttribute(flag, 1));
}

function buildGlasses() {
  const g = new THREE.Group();
  g.name = 'look-glasses';
  const frame = new THREE.MeshStandardMaterial({ color: '#51483F', roughness: 0.4, metalness: 0.2 });
  const lens = new THREE.MeshStandardMaterial({ color: '#E8F1F5', transparent: true, opacity: 0.25, roughness: 0.1 });
  [-1, 1].forEach((s) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.006, 8, 28), frame);
    ring.position.set(s * 0.062, 0.762, 0.2);
    g.add(ring);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.04, 24), lens);
    glass.position.set(s * 0.062, 0.762, 0.199);
    g.add(glass);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.2), frame);
    arm.position.set(s * 0.104, 0.765, 0.1);
    arm.rotation.y = s * 0.12;
    g.add(arm);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.006, 0.006), frame);
  bridge.position.set(0, 0.77, 0.205);
  g.add(bridge);
  return g;
}

function buildFreckles() {
  const g = new THREE.Group();
  g.name = 'look-freckles';
  const m = new THREE.MeshBasicMaterial({ color: '#9C6B4E', transparent: true, opacity: 0.7 });
  [-1, 1].forEach((s) => {
    [[0.08, 0.722], [0.1, 0.712], [0.088, 0.703], [0.112, 0.725], [0.067, 0.712]].forEach(([x, y]) => {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 8), m);
      const z = 0.178 - Math.abs(x) * 0.15;
      d.position.set(s * x, y, z);
      d.rotation.y = s * 0.35;
      g.add(d);
    });
  });
  return g;
}

/** Move a group built in character space under the head bone. */
function onHead(rig, g) {
  g.position.sub(JOINTS.head);
  rig.bones.head.add(g);
}

/**
 * Dress the rig in a look. Safe to call again whenever the look changes.
 * Returns nothing; everything it adds is named "look-*" and replaced next time.
 */
export function applyLook(rig, look = DEFAULT_LOOK) {
  const L = { ...DEFAULT_LOOK, ...look };
  const own = false; // the avatar's own painted hair is always swapped for a smooth one
  rig.group.traverse((o) => {
    if (o.isMesh && o.name === 'avatar_base') {
      const u = recolourable(o);
      u.uSkin.value.set(lookColor(SKIN_TONES, L.skin, 'porcelain'));
      u.uHair.value.set(lookColor(HAIR_COLORS, L.hairColor, 'dark'));
      u.uHideHair.value = own ? 0 : 1;
    }
    if (o.name === 'Blush') o.visible = !!L.blush;
  });
  const head = rig.bones.head;
  head.children.filter((c) => c.name?.startsWith('look-')).forEach((c) => {
    head.remove(c);
    c.traverse((m) => { if (m.isMesh && !m.userData.keep) m.geometry.dispose(); });
  });
  if (!own) onHead(rig, buildHair(L.hair, lookColor(HAIR_COLORS, L.hairColor, 'dark')));
  if (L.glasses) onHead(rig, buildGlasses());
  if (L.freckles) onHead(rig, buildFreckles());
}
