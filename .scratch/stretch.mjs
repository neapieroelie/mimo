import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const { rigCharacter } = await import('/home/claude/mimo/src/scene/autoRig.js');
const load = (f) => new Promise((res, rej) => {
  const l = new GLTFLoader();
  l.register((parser) => ({ name: 'notex', loadTexture: () => Promise.resolve(null) }));
  const b = fs.readFileSync(f); l.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', (g) => res(g.scene), rej);
});
const base = await load('public/assets/characters/avatar/avatar_base.glb');
const top = await load(`public/assets/characters/clothes/${process.argv[2] || 'cloth_knit_sweater'}.glb`);
const rig = rigCharacter([base, top]);
const pose = JSON.parse(process.argv[3] || '{"upperArm_L":[0,0,1.25],"upperArm_R":[0,0,-1.25],"lowerArm_L":[0,0,0.25],"lowerArm_R":[0,0,-0.25]}');
for (const [n, r] of Object.entries(pose)) rig.bones[n].rotation.set(...r);
rig.group.updateMatrixWorld(true);
rig.skeleton.update();
let report = [];
rig.group.traverse((m) => {
  if (!m.isSkinnedMesh) return;
  const g = m.geometry, pos = g.attributes.position, idx = g.index.array;
  const rest = [], posed = [];
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i);
    rest.push(v.clone().applyMatrix4(m.matrixWorld));
    const p = v.clone(); m.applyBoneTransform(i, p); posed.push(p.applyMatrix4(m.matrixWorld));
  }
  let bad = 0, worst = 0, cents = [];
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
    let ratio = 0;
    for (const [x, y] of [[a, b], [b, c], [c, a]]) {
      const r0 = rest[x].distanceTo(rest[y]), r1 = posed[x].distanceTo(posed[y]);
      ratio = Math.max(ratio, r1 / Math.max(r0, 1e-4), (r1 - r0) > 0.03 ? 9 : 0);
    }
    if (ratio > 2.5 && (!process.env.SIDE || Math.sign(rest[a].x) == +process.env.SIDE)) { cents.push(['ratio', +ratio.toFixed(1)]); bad++; const sw = g.attributes.skinWeight, si = g.attributes.skinIndex; const armW = (i) => { let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) >= 4 && si.getComponent(i, k) <= 7) w += sw.getComponent(i, k); return +w.toFixed(2); }; cents.push([a, b, c].map((i) => [...rest[i].toArray().map((v) => +v.toFixed(3)), armW(i)])); }
    worst = Math.max(worst, ratio);
  }
  report.push({ mesh: m.name, tris: idx.length / 3, bad }); if (process.env.V) cents.slice(0, 40).forEach((c) => console.log(m.name, JSON.stringify(c)));
});
console.log(JSON.stringify(report, null, 1));
