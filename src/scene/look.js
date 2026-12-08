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
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSkin; uniform vec3 uSkinFrom; uniform vec3 uHair; uniform vec3 uHairFrom;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          // light texels are skin, dark ones hair; keep the painted shading by scaling
          float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          float isSkin = smoothstep(0.12, 0.38, lum);
          vec3 skinK = uSkin / max(uSkinFrom, vec3(0.001));
          vec3 hairK = uHair / max(uHairFrom, vec3(0.001));
          diffuseColor.rgb *= mix(hairK, skinK, isSkin);
        }`);
  };
  m.customProgramCacheKey = () => 'mimo-avatar-look';
  mesh.material = m;
  mesh.userData.look = u;
  return u;
}

/* ── hair styles: built in character space, then moved under the head bone ── */
const HEAD = { c: new THREE.Vector3(0, 0.81, -0.02), r: 0.255 };
const hairMats = new Map();
const hairMat = (color) => {
  if (!hairMats.has(color)) hairMats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }));
  return hairMats.get(color);
};

function ball(g, r, [x, y, z], mat, s = [1, 1, 1]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat);
  m.position.set(x, y, z); m.scale.set(...s); m.castShadow = true;
  g.add(m);
  return m;
}
function shell(g, mat, { r = HEAD.r + 0.018, top = 0.12, bottom = 0.62, open = Math.PI * 0.62, y = HEAD.c.y, sy = 1 } = {}) {
  // a sphere band around the head, open at the face
  const geo = new THREE.SphereGeometry(r, 32, 18, Math.PI / 2 + open / 2, Math.PI * 2 - open, Math.PI * top, Math.PI * (bottom - top));
  const m = new THREE.Mesh(geo, mat);
  m.position.set(HEAD.c.x, y, HEAD.c.z);
  m.scale.y = sy;
  m.castShadow = true;
  g.add(m);
  return m;
}
function chain(g, from, to, r0, r1, n, mat, wiggle = 0) {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = new THREE.Vector3().lerpVectors(from, to, t);
    if (wiggle) p.x += Math.sin(i * 1.7) * wiggle;
    ball(g, r0 + (r1 - r0) * t, p.toArray(), mat);
  }
}

const STYLES = {
  short: () => {},
  bald: () => {},
  bob(g, mat) {
    shell(g, mat, { bottom: 0.66 });
    ball(g, 0.09, [0, 0.98, 0.05], mat, [2.1, 0.55, 1.4]); // a soft fringe
  },
  long(g, mat) {
    shell(g, mat, { bottom: 0.6 });
    const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.3, 6, 16), mat);
    back.position.set(0, 0.6, -0.17); back.scale.set(1.15, 1, 0.42); back.castShadow = true;
    g.add(back);
    [-1, 1].forEach((s) => chain(g, new THREE.Vector3(s * 0.235, 0.78, 0.02), new THREE.Vector3(s * 0.2, 0.47, 0.04), 0.06, 0.045, 6, mat));
  },
  ponytail(g, mat) {
    ball(g, 0.05, [0, 0.9, -0.265], hairMat('#D6B4B0'));
    chain(g, new THREE.Vector3(0, 0.88, -0.3), new THREE.Vector3(0, 0.55, -0.36), 0.075, 0.04, 7, mat, 0.012);
  },
  buns(g, mat) {
    [-1, 1].forEach((s) => {
      ball(g, 0.095, [s * 0.16, 1.02, -0.04], mat);
      ball(g, 0.03, [s * 0.13, 0.96, -0.02], hairMat('#D6B4B0'));
    });
  },
  curls(g, mat) {
    // a cloud of curls on top, sides and back
    const n = 70;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const theta = Math.acos(1 - 1.3 * k); // upper part of the sphere, a bit past the middle
      const phi = i * 2.399963;
      const dir = new THREE.Vector3(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
      if (dir.z > 0.45 && dir.y < 0.55) continue; // keep the face clear
      const p = HEAD.c.clone().addScaledVector(dir, HEAD.r + 0.035);
      ball(g, 0.055 + (i % 3) * 0.008, p.toArray(), mat);
    }
  },
  braids(g, mat) {
    shell(g, mat, { bottom: 0.5 });
    [-1, 1].forEach((s) => {
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        ball(g, 0.042 - t * 0.012, [s * (0.21 - t * 0.03) + (i % 2 ? 0.012 : -0.012) * s, 0.74 - t * 0.36, 0.0 + t * 0.06], mat, [1, 1.15, 1]);
      }
      ball(g, 0.022, [s * 0.18, 0.36, 0.06], hairMat('#D6B4B0'));
    });
  },
};

function buildHair(style, color) {
  const g = new THREE.Group();
  g.name = 'look-hair';
  (STYLES[style] || STYLES.short)(g, hairMat(color));
  return g;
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
  rig.group.traverse((o) => {
    if (o.isMesh && o.name === 'avatar_base') {
      const u = recolourable(o);
      u.uSkin.value.set(lookColor(SKIN_TONES, L.skin, 'porcelain'));
      u.uHair.value.set(L.hair === 'bald' ? lookColor(SKIN_TONES, L.skin, 'porcelain') : lookColor(HAIR_COLORS, L.hairColor, 'dark'));
      if (L.hair === 'bald') u.uHair.value.lerp(new THREE.Color('#3A2E26'), 0.25); // a soft shaved shadow
    }
    if (o.name === 'Blush') o.visible = !!L.blush;
  });
  const head = rig.bones.head;
  head.children.filter((c) => c.name?.startsWith('look-')).forEach((c) => head.remove(c));
  onHead(rig, buildHair(L.hair, lookColor(HAIR_COLORS, L.hairColor, 'dark')));
  if (L.glasses) onHead(rig, buildGlasses());
  if (L.freckles) onHead(rig, buildFreckles());
}
