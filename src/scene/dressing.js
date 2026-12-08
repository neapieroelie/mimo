// Code-side styling on top of some team models. The .glb files are untouched:
// these add soft furnishings and patterns that the flat-coloured, UV-less
// models can't carry. Remove an entry here when the team's model has its own.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ── textures ─────────────────────────────────────────── */
let knitTex;
/** Chunky knit with stripes, for throws. */
function knit() {
  if (knitTex) return knitTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const bands = ['#E4D3A5', '#E4D3A5', '#F7F2EB', '#D6B4B0', '#F7F2EB', '#E4D3A5', '#E4D3A5', '#E4D3A5'];
  bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 32, 256, 32); });
  // knit "V" stitches
  g.strokeStyle = 'rgba(117,105,92,0.18)';
  g.lineWidth = 2.5;
  for (let y = 0; y < 256; y += 10) {
    for (let x = 0; x < 256; x += 12) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 8); g.lineTo(x + 12, y); g.stroke();
    }
  }
  knitTex = new THREE.CanvasTexture(c);
  knitTex.colorSpace = THREE.SRGBColorSpace;
  knitTex.wrapS = knitTex.wrapT = THREE.RepeatWrapping;
  return knitTex;
}

/**
 * A quilted blanket: diamond stitching + little tufts, worked out from the
 * model's own coordinates (the bed model has no UVs).
 */
const quiltCache = new WeakMap();
function quilted(base) {
  if (quiltCache.has(base)) return quiltCache.get(base);
  const m = base.clone();
  quiltCache.set(base, m);
  m.name = `${base.name}_quilted`;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vQuilt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQuilt = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vQuilt;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float s = 0.15;
          vec2 q = vQuilt.xz / s;
          vec2 a = abs(fract(vec2(q.x + q.y, q.x - q.y) * 0.5) - 0.5);   // diamond grid
          float seam = 1.0 - smoothstep(0.015, 0.05, min(a.x, a.y));
          vec2 d = fract(vec2(q.x + q.y, q.x - q.y) * 0.5) - 0.5;
          float puff = 1.0 - smoothstep(0.0, 0.5, length(d));             // soft puffy middles
          diffuseColor.rgb *= 0.9 + 0.12 * puff;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.72, seam);
          float tuft = 1.0 - smoothstep(0.03, 0.07, length(a));            // little ties where seams cross
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.95, 0.92), tuft * 0.85);
        }`);
  };
  m.customProgramCacheKey = () => 'mimo-quilted';
  return m;
}

const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });

function soft(mesh) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.raycast = THREE.Mesh.prototype.raycast; return mesh; }

/* ── the fluffy bed ───────────────────────────────────── */
// Model space: x ±0.49, z −1 (headboard) … +0.99 (foot); the blanket's top is at
// y ≈ 0.625 and runs from z −0.42 to the foot.
let bedParts;
function bedExtras() {
  if (bedParts) return bedParts;
  const sheetMat = std({ color: '#FBF6EE' });
  const throwMat = std({ map: knit(), roughness: 1 });
  const parts = [];
  // turned-down sheet along the top of the blanket
  const sheet = new THREE.Mesh(box(0.98, 0.03, 0.17, 0.014), sheetMat);
  sheet.position.set(0, 0.607, -0.39);
  parts.push(sheet);
  // a chunky knit throw over the foot, hanging down both sides
  const top = new THREE.Mesh(box(1.0, 0.035, 0.36, 0.015), throwMat);
  top.position.set(0, 0.64, 0.66);
  parts.push(top);
  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(box(0.035, 0.22, 0.36, 0.014), throwMat);
    flap.position.set(side * 0.505, 0.54, 0.66);
    flap.rotation.z = side * 0.05;
    parts.push(flap);
  });
  // cushions in front of the pillows
  const rose = new THREE.Mesh(box(0.32, 0.24, 0.09, 0.045), std({ color: '#D6B4B0' }));
  rose.position.set(0.13, 0.74, -0.6);
  rose.rotation.set(-0.42, 0.12, 0.06);
  parts.push(rose);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.3, 20), std({ color: '#E4D3A5' }));
  roll.rotation.z = Math.PI / 2;
  roll.position.set(-0.15, 0.7, -0.52);
  parts.push(roll);
  [-0.15 - 0.15, -0.15 + 0.15].forEach((x) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.01, 20), std({ color: '#D2B98A' }));
    cap.rotation.z = Math.PI / 2;
    cap.position.set(x, 0.7, -0.52);
    parts.push(cap);
  });
  bedParts = parts;
  return parts;
}

const DRESSERS = {
  set02_fluffy_bed(root, ghost) {
    root.traverse((o) => {
      if (!o.isMesh || ghost) return;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      const swapped = list.map((m) => (m.name === 'MAT_Accent' ? quilted(m) : m));
      o.material = Array.isArray(o.material) ? swapped : swapped[0];
    });
    const extras = new THREE.Group();
    extras.name = 'dressing';
    bedExtras().forEach((m) => {
      const c = m.clone();
      if (ghost) {
        c.material = m.material.clone();
        c.material.transparent = true; c.material.opacity = 0.6; c.material.depthWrite = false;
        c.raycast = () => null;
      } else soft(c);
      extras.add(c);
    });
    root.add(extras);
  },
};

/** Add the code-side extras for this item (returns the same root). */
export function dress(itemId, root, ghost = false) {
  const fn = DRESSERS[itemId];
  if (fn && !root.getObjectByName('dressing')) fn(root, ghost);
  return root;
}
