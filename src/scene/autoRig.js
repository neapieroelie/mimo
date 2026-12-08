// ⚠️ TEMPORARY CODE RIG — the supplied avatar has no skeleton (the FBX in
// source-assets is the un-rigged mesh prepared for Mixamo). Until Ava & Yoon
// deliver a skinned GLB with idle/walk/jump clips (checklist C1–C3), this
// builds a small skeleton from the proportions in their builder script
// (sd_v2_character_builder.py) and weights the body AND every clothing piece
// with the same position-based rule, so clothes bend with the limbs.
//
// glTF space here = Blender space with y = z_b − 0.21 (floor), z = −y_b; the
// character faces +Z, so +X is the character's left.
import * as THREE from 'three';

const S30 = Math.sin(Math.PI / 6);
const C30 = Math.cos(Math.PI / 6);

/** Joint positions (metres) from the builder script. */
export const JOINTS = {
  hips: new THREE.Vector3(0, 0.27, 0),
  spine: new THREE.Vector3(0, 0.40, 0),
  chest: new THREE.Vector3(0, 0.50, 0),
  head: new THREE.Vector3(0, 0.585, 0),
  shoulder: (s) => new THREE.Vector3(s * 0.09, 0.535, -0.006),
  armDir: (s) => new THREE.Vector3(s * S30, -C30, 0), // 30° A-pose
  upperArmLen: 0.12,
  hip: (s) => new THREE.Vector3(s * 0.06, 0.26, -0.004),
  knee: (s) => new THREE.Vector3(s * 0.061, 0.15, -0.002),
};

const SIDES = [1, -1];
const sideName = (s) => (s > 0 ? 'L' : 'R');
export const BONE_NAMES = ['hips', 'spine', 'chest', 'head', 'upperArm_L', 'lowerArm_L', 'upperArm_R', 'lowerArm_R', 'thigh_L', 'shin_L', 'thigh_R', 'shin_R'];
const IDX = Object.fromEntries(BONE_NAMES.map((n, i) => [n, i]));

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Skin weights for one vertex (position p, normal n, both in character space). */
export function weightsFor(p, n) {
  const w = {};
  const add = (bone, v) => { if (v > 0.001) w[bone] = (w[bone] || 0) + v; };

  // ── arms: tube along the 30° A-pose direction; the normal must face away
  //    from the arm axis so the torso's side isn't grabbed by the arm.
  const s = p.x >= 0 ? 1 : -1;
  const sh = JOINTS.shoulder(s);
  const d = JOINTS.armDir(s);
  const rel = p.clone().sub(sh);
  const t = rel.dot(d);
  const closest = sh.clone().addScaledVector(d, Math.min(Math.max(t, 0), 0.32));
  const radial = p.clone().sub(closest);
  const r = radial.length();
  // The normal test only matters right beside the torso (≈0.11 half-width,
  // ≈0.135 with a sweater). Below the elbow or outside that, everything near
  // the axis is arm, including the palm's inner side and the inside of cuffs.
  const awayFromTorso = Math.abs(p.x) > 0.17 || (t > 0.2 && r < 0.06);
  const facesOut = r < 0.018 || awayFromTorso || (n ? n.dot(radial.normalize()) > 0.15 : true);
  const maxR = 0.075;
  const isArm = Math.abs(p.x) > 0.075 && p.y > 0.2 && p.y < 0.64 && t > -0.01 && r < maxR && facesOut;
  if (isArm) {
    const root = smooth(-0.01, 0.05, t); // blend into the chest at the shoulder
    const lower = smooth(0.095, 0.145, t);
    add('chest', 1 - root);
    add(`upperArm_${sideName(s)}`, root * (1 - lower));
    add(`lowerArm_${sideName(s)}`, root * lower);
  } else {
    // ── legs (pants, shoes and feet included)
    const leg = 1 - smooth(0.24, 0.31, p.y);
    if (leg > 0) {
      const ls = sideName(p.x >= 0 ? 1 : -1);
      const centre = 1 - smooth(0.0, 0.035, Math.abs(p.x)); // crotch seam: shared by both legs
      const shin = 1 - smooth(0.13, 0.175, p.y);
      const legW = leg * (1 - centre * 0.5);
      add(`thigh_${ls}`, legW * (1 - shin));
      add(`shin_${ls}`, legW * shin);
      if (centre > 0) {
        const other = ls === 'L' ? 'R' : 'L';
        add(`thigh_${other}`, leg * centre * 0.5 * (1 - shin));
        add(`shin_${other}`, leg * centre * 0.5 * shin);
      }
    }
    // ── torso → head
    const body = 1 - leg;
    if (body > 0) {
      const headW = smooth(0.555, 0.615, p.y);
      const chestW = smooth(0.42, 0.50, p.y) * (1 - headW);
      const spineW = smooth(0.33, 0.41, p.y) * (1 - chestW - headW);
      add('head', body * headW);
      add('chest', body * chestW);
      add('spine', body * Math.max(0, spineW));
      add('hips', body * Math.max(0, 1 - headW - chestW - spineW));
    }
  }

  // keep the 4 strongest, normalise
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = top.reduce((a, [, v]) => a + v, 0) || 1;
  return top.map(([bone, v]) => [IDX[bone], v / sum]);
}

/** Adds skinIndex/skinWeight to a geometry (once; geometries are shared between clones). */
function skinGeometry(geom, matrix) {
  if (geom.userData.mimoSkinned) return geom;
  const pos = geom.attributes.position;
  const nor = geom.attributes.normal;
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
  const si = new Uint16Array(pos.count * 4);
  const sw = new Float32Array(pos.count * 4);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(matrix);
    if (nor) n.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize();
    const ws = weightsFor(p, nor ? n : null);
    ws.forEach(([b, v], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = v; });
  }
  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geom.userData.mimoSkinned = true;
  return geom;
}

/** Builds the bone hierarchy. Returns { root, bones: {name: Bone}, rest: {name: Vector3} }. */
export function buildSkeleton() {
  const bones = {};
  const mk = (name, worldPos, parent) => {
    const b = new THREE.Bone();
    b.name = name;
    const parentWorld = parent ? parent.userData.world : new THREE.Vector3();
    b.position.copy(worldPos).sub(parentWorld);
    b.userData.world = worldPos.clone();
    if (parent) parent.add(b);
    bones[name] = b;
    return b;
  };
  const hips = mk('hips', JOINTS.hips, null);
  const spine = mk('spine', JOINTS.spine, hips);
  const chest = mk('chest', JOINTS.chest, spine);
  mk('head', JOINTS.head, chest);
  for (const s of SIDES) {
    const sh = JOINTS.shoulder(s);
    const up = mk(`upperArm_${sideName(s)}`, sh, chest);
    mk(`lowerArm_${sideName(s)}`, sh.clone().addScaledVector(JOINTS.armDir(s), JOINTS.upperArmLen), up);
    const th = mk(`thigh_${sideName(s)}`, JOINTS.hip(s), hips);
    mk(`shin_${sideName(s)}`, JOINTS.knee(s), th);
  }
  const rest = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.position.clone()]));
  return { root: hips, bones, rest };
}

/**
 * Turns every mesh under `sources` (model roots in character space) into
 * SkinnedMeshes bound to one shared skeleton. Returns a Group to add to the scene.
 * Morph targets (face expressions, blink) are kept.
 */
export function rigCharacter(sources) {
  const group = new THREE.Group();
  group.name = 'mimo-rig';
  const { root, bones, rest } = buildSkeleton();
  group.add(root);
  group.updateMatrixWorld(true);
  const ordered = BONE_NAMES.map((n) => bones[n]);
  const skeleton = new THREE.Skeleton(ordered);

  for (const src of sources) {
    src.updateMatrixWorld(true);
    src.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.matrixWorld.clone();
      skinGeometry(o.geometry, m);
      const sm = new THREE.SkinnedMesh(o.geometry, o.material);
      sm.name = o.name;
      if (o.morphTargetDictionary) {
        sm.morphTargetDictionary = o.morphTargetDictionary;
        sm.morphTargetInfluences = o.morphTargetInfluences.slice();
      }
      sm.castShadow = true;
      sm.receiveShadow = true;
      sm.frustumCulled = false;
      // geometry is already in character space via `m`; bake it as the mesh transform
      m.decompose(sm.position, sm.quaternion, sm.scale);
      group.add(sm);
      sm.updateMatrixWorld(true);
      sm.bind(skeleton, sm.matrixWorld.clone());
    });
  }
  return { group, bones, rest, skeleton };
}
