// Checks the code rig's skin weights: lists arm/hand vertices that ended up on the body.
// Usage: node tools/rigcheck.mjs public/assets/characters/avatar/avatar_base.glb public/assets/characters/clothes/*.glb
import { NodeIO } from '@gltf-transform/core';
import * as THREE from 'three';
const { weightsFor, BONE_NAMES } = await import('../src/scene/autoRig.js');
const io = new NodeIO();
const files = process.argv.slice(2);
for (const f of files) {
  const doc = await io.read(f);
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const M = new THREE.Matrix4().fromArray(node.getWorldMatrix());
    const N = new THREE.Matrix3().getNormalMatrix(M);
    let bad = [], arm = 0, total = 0;
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION'), nor = prim.getAttribute('NORMAL');
      for (let i = 0; i < pos.getCount(); i++) {
        const p = new THREE.Vector3(...pos.getElement(i, [])).applyMatrix4(M);
        const n = nor ? new THREE.Vector3(...nor.getElement(i, [])).applyMatrix3(N).normalize() : null;
        const w = weightsFor(p, n); total++;
        const armW = w.filter(([b]) => BONE_NAMES[b].includes('Arm')).reduce((a, [, v]) => a + v, 0);
        if (armW > 0.5) arm++;
        if (Math.abs(p.x) > 0.13 && p.y < 0.5 && armW < 0.5) bad.push([n && n.toArray().map(v=>+v.toFixed(2)).join('/'), w.map(([b,v])=>BONE_NAMES[b]+v.toFixed(2)).join('+'), +p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)]);
      }
    }
    let grabbed=0; // torso verts wrongly on the arm
    console.log(f.split('/').pop(), node.getName(), 'verts', total, 'arm', arm, 'unarmed-outside', bad.length, bad.slice(0, 6).map(b=>b.join(',')).join(' | '));
  }
}
