// Surface textures made in code (wood grain, linen, knit, wicker, bouclé, velvet,
// corduroy), for the higher catalogue levels: level 1 is plain, level 3 and up
// get real materials. Which piece gets which finish: src/config/finishes.js.
//
// The team's models have no UVs, so texture coordinates are worked out from each
// part's position (box projection, in metres): a texture has the same scale on
// every piece, whatever its size.
import * as THREE from 'three';
import { FINISHES } from '../config/finishes.js';

const SIZE = 256;

/** Tiny seeded random, so every texture looks the same on every load. */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** Each pattern draws in greys on white: the material's own colour tints it. */
const PATTERNS = {
  wood: { perMetre: 1.6, bump: 0.4, roughness: 0.62, draw(g, r) {
    g.fillStyle = '#F4F1EC'; g.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 34; i++) {
      const y0 = r() * SIZE, amp = 2 + r() * 5, f = 1 + Math.floor(r() * 2), shade = 150 + r() * 70;
      g.strokeStyle = `rgba(${shade - 30},${shade - 45},${shade - 60},${0.08 + r() * 0.16})`;
      g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath();
      for (let x = 0; x <= SIZE; x += 4) {
        const y = y0 + Math.sin((x / SIZE) * Math.PI * 2 * f + i) * amp;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 2; i++) { // a couple of knots
      const x = r() * SIZE, y = r() * SIZE;
      for (let k = 5; k > 0; k--) { g.strokeStyle = `rgba(120,90,60,${0.05 * k})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, k * 3.2, k * 1.3, 0, 0, Math.PI * 2); g.stroke(); }
    }
  } },
  linen: { perMetre: 7, bump: 0.35, roughness: 0.95, draw(g, r) {
    g.fillStyle = '#F2F0EA'; g.fillRect(0, 0, SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 2) { g.fillStyle = `rgba(90,80,70,${0.04 + r() * 0.1})`; g.fillRect(0, y, SIZE, 1); }
    for (let x = 0; x < SIZE; x += 2) { g.fillStyle = `rgba(90,80,70,${0.04 + r() * 0.09})`; g.fillRect(x, 0, 1, SIZE); }
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(90,80,70,0.12)'; g.fillRect(r() * SIZE, r() * SIZE, 4 + r() * 18, 1); } // slubs
  } },
  knit: { perMetre: 5, bump: 1, roughness: 1, draw(g) {
    g.fillStyle = '#E9E5DD'; g.fillRect(0, 0, SIZE, SIZE);
    const w = 16, h = 16;
    for (let y = 0; y < SIZE; y += h) {
      for (let x = 0; x < SIZE; x += w) {
        [[x, x + w / 2], [x + w, x + w / 2]].forEach(([a, b]) => {
          const grad = g.createLinearGradient(a, y, b, y + h);
          grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(1, '#C9C2B6');
          g.fillStyle = grad;
          g.beginPath(); g.ellipse((a + b) / 2, y + h / 2, w / 4.2, h / 1.6, a < b ? -0.55 : 0.55, 0, Math.PI * 2); g.fill();
        });
      }
    }
  } },
  wicker: { perMetre: 6, bump: 1, roughness: 0.9, draw(g) {
    g.fillStyle = '#B8AC98'; g.fillRect(0, 0, SIZE, SIZE);
    const s = 32;
    for (let y = 0; y < SIZE; y += s) {
      for (let x = 0; x < SIZE; x += s) {
        const across = ((x + y) / s) % 2 === 0;
        for (let i = 0; i < 4; i++) {
          const grad = across ? g.createLinearGradient(x, y + i * 8, x, y + i * 8 + 7) : g.createLinearGradient(x + i * 8, y, x + i * 8 + 7, y);
          grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(0.5, '#F1EADC'); grad.addColorStop(1, '#C8BCA6');
          g.fillStyle = grad;
          if (across) g.fillRect(x + 1, y + i * 8 + 0.5, s - 2, 7); else g.fillRect(x + i * 8 + 0.5, y + 1, 7, s - 2);
        }
      }
    }
  } },
  boucle: { perMetre: 6, bump: 1.4, roughness: 1, draw(g, r) {
    g.fillStyle = '#EEEBE4'; g.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 1400; i++) {
      const x = r() * SIZE, y = r() * SIZE, rad = 1.5 + r() * 3.2;
      g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(170,160,145,0.45)';
      g.lineWidth = 1.2;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.stroke();
    }
  } },
  velvet: { perMetre: 1.2, bump: 0.25, roughness: 0.55, draw(g, r) {
    g.fillStyle = '#F3F0EC'; g.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 40; i++) {
      const x = r() * SIZE, y = r() * SIZE, rad = 30 + r() * 70;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      const light = r() < 0.5;
      grad.addColorStop(0, light ? 'rgba(255,255,255,0.3)' : 'rgba(170,160,150,0.08)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(0, 0, SIZE, SIZE);
    }
  } },
  corduroy: { perMetre: 9, bump: 1.2, roughness: 0.9, draw(g) {
    for (let x = 0; x < SIZE; x += 8) {
      const grad = g.createLinearGradient(x, 0, x + 8, 0);
      grad.addColorStop(0, '#BDB4A8'); grad.addColorStop(0.45, '#FFFFFF'); grad.addColorStop(1, '#BDB4A8');
      g.fillStyle = grad; g.fillRect(x, 0, 8, SIZE);
    }
  } },
};
export const FINISH_KINDS = Object.keys(PATTERNS);

const maps = new Map();
function textures(kind) {
  if (!maps.has(kind)) {
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    PATTERNS[kind].draw(c.getContext('2d'), rng(kind.length * 977 + kind.charCodeAt(0)));
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const bump = new THREE.CanvasTexture(c);
    [map, bump].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; });
    maps.set(kind, { map, bump });
  }
  return maps.get(kind);
}

const finishedMats = new Map();
function finished(material, kind) {
  const key = `${material.uuid}|${kind}`;
  if (!finishedMats.has(key)) {
    const p = PATTERNS[kind];
    const { map, bump } = textures(kind);
    const m = material.clone();
    m.map = map;
    m.bumpMap = bump;
    m.bumpScale = p.bump;
    if ('roughness' in m) m.roughness = p.roughness;
    m.name = `${material.name || 'mat'}_${kind}`;
    m.needsUpdate = true;
    finishedMats.set(key, m);
  }
  return finishedMats.get(key);
}

const hex = (m) => (m.color ? `#${m.color.getHexString()}`.toLowerCase() : '');
/** Which finish a material gets: a rule matches the material name (GLBs) or its colour (code-built pieces). */
function kindFor(material, rules) {
  for (const [match, kind] of Object.entries(rules)) {
    if (match === '*') continue;
    if (match.startsWith('#') ? hex(material) === match.toLowerCase() : (material.name || '').toLowerCase().includes(match.toLowerCase())) return kind;
  }
  return rules['*'] || null;
}

const tmp = new THREE.Vector3();
const nrm = new THREE.Vector3();
/** Box-projected UVs in the piece's own metres, so textures keep one scale. */
function boxUV(mesh, perMetre) {
  const src = mesh.geometry;
  const geo = src.clone();
  const pos = geo.attributes.position;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const normal = geo.attributes.normal;
  const nMat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    nrm.fromBufferAttribute(normal, i).applyMatrix3(nMat);
    const ax = Math.abs(nrm.x), ay = Math.abs(nrm.y), az = Math.abs(nrm.z);
    let u, v;
    if (ay >= ax && ay >= az) { u = tmp.x; v = tmp.z; } else if (ax >= az) { u = tmp.z; v = tmp.y; } else { u = tmp.x; v = tmp.y; }
    uv[i * 2] = u * perMetre;
    uv[i * 2 + 1] = v * perMetre;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function applyFinishes(root, rules) {
  root.updateMatrixWorld(true);
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const kinds = list.map((m) => kindFor(m, rules));
    const first = kinds.find(Boolean);
    if (!first) return;
    // UVs in the piece's own space (the root may sit anywhere when this runs)
    const saved = o.matrixWorld.clone();
    o.matrixWorld.premultiply(inverse);
    o.geometry = boxUV(o, PATTERNS[first].perMetre);
    o.matrixWorld.copy(saved);
    const out = list.map((m, i) => (kinds[i] ? finished(m, kinds[i]) : m));
    o.material = Array.isArray(o.material) ? out : out[0];
  });
}

const templates = new Map();
/**
 * A copy of `root` with its finishes, for a catalogue item. Pieces without a
 * finish come back untouched. The finished version is made once per item.
 */
export function withFinishes(itemId, root) {
  const rules = itemId && FINISHES[itemId];
  if (!rules || typeof document === 'undefined') return root;
  if (!templates.has(itemId)) {
    const t = root.clone(true);
    applyFinishes(t, typeof rules === 'string' ? { '*': rules } : rules);
    templates.set(itemId, t);
  }
  return templates.get(itemId).clone(true);
}
