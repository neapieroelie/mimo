// Lists each mesh primitive of a GLB with its material and local bounds (for placing effects).
// usage: node tools/inspect-glb.mjs <file.glb> [...]
import { NodeIO } from '@gltf-transform/core';
const io = new NodeIO();
const r = (a) => a.map((x) => +x.toFixed(3));
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f);
  console.log('==', f.split('/').pop());
  for (const n of doc.getRoot().listNodes()) {
    const m = n.getMesh(); if (!m) continue;
    const s = n.getScale(), t = n.getTranslation();
    for (const p of m.listPrimitives()) {
      const pos = p.getAttribute('POSITION'); const mt = p.getMaterial();
      const min = pos.getMin([]), max = pos.getMax([]);
      const uv = p.getAttribute('TEXCOORD_0');
      console.log(' ', n.getName(), mt?.getName(), 'min', r(min.map((v,i)=>v*s[i]+t[i])), 'max', r(max.map((v,i)=>v*s[i]+t[i])), 'verts', pos.getCount(), uv ? 'uv ' + r(uv.getMin([])) + '..' + r(uv.getMax([])) : 'no-uv', mt?.getBaseColorTexture() ? 'TEX' : '');
    }
  }
}
