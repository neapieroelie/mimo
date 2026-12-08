// Floor and wall finishes, drawn in code (no image files): wood planks with grain
// and knots, basket-weave parquet, glazed tiles, a checkerboard; wallpaper dots,
// subway tiles, panelling, beadboard and stripes.
//
// Floors: one 1024 px canvas covers 2 × 2 m and repeats. A matching bump map
// makes the seams and grout catch the light.
import * as THREE from 'three';

const PX = 1024; // canvas size, = 2 m
const M = PX / 2; // pixels per metre

/** Repeatable pseudo-random numbers, so a room looks the same every visit. */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + k)));
  return `#${c.getHexString()}`;
};
const canvas = () => { const c = document.createElement('canvas'); c.width = PX; c.height = PX; return c; };

/** Draw `fn(x)` at x and its wrapped copies so a shape crossing the edge tiles seamlessly. */
const wrapX = (x, w, fn) => { fn(x); if (x + w > PX) fn(x - PX); if (x < 0) fn(x + PX); };

function grain(g, x, y, w, h, base, r, along = 'x') {
  // long wavy grain lines + the odd knot
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  const lines = Math.round((along === 'x' ? h : w) / 5);
  for (let i = 0; i < lines; i++) {
    g.strokeStyle = shade(base, -0.04 - r() * 0.06);
    g.globalAlpha = 0.25 + r() * 0.35;
    g.lineWidth = 0.6 + r() * 1.4;
    const off = (i + r()) * ((along === 'x' ? h : w) / lines);
    const amp = 1 + r() * 3;
    const fq = 0.004 + r() * 0.01;
    const ph = r() * 6;
    g.beginPath();
    if (along === 'x') for (let t = 0; t <= w; t += 8) g.lineTo(x + t, y + off + Math.sin(t * fq + ph) * amp);
    else for (let t = 0; t <= h; t += 8) g.lineTo(x + off + Math.sin(t * fq + ph) * amp, y + t);
    g.stroke();
  }
  if (r() < 0.35) {
    const kx = x + w * (0.2 + r() * 0.6);
    const ky = y + h * (0.3 + r() * 0.4);
    for (let i = 4; i > 0; i--) {
      g.globalAlpha = 0.18 + (4 - i) * 0.08;
      g.strokeStyle = shade(base, -0.1);
      g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(kx, ky, (along === 'x' ? 5 : 3) * i, (along === 'x' ? 3 : 5) * i * 0.6, 0, 0, Math.PI * 2); g.stroke();
    }
  }
  g.globalAlpha = 1;
  // a soft sheen along each board
  const sheen = along === 'x' ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.07)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.05)');
  g.fillStyle = sheen; g.fillRect(x, y, w, h);
  g.restore();
}

function planks(g, b, theme, r) {
  const width = Math.round((theme.plank || 0.2) * M);
  const rows = Math.round(PX / width);
  const rowH = PX / rows;
  for (let row = 0; row < rows; row++) {
    const y = row * rowH;
    let x = -r() * M;
    while (x < PX) {
      const len = (0.7 + r() * 0.9) * M;
      const col = shade(theme.floorColor, (r() - 0.5) * 0.07);
      wrapX(x, len, (xx) => {
        g.fillStyle = col; g.fillRect(xx, y, len, rowH);
        grain(g, xx, y, len, rowH, theme.floorColor, rng(Math.floor(x * 7 + row * 131)), 'x');
        // end joint
        g.fillStyle = shade(theme.floorLine, -0.08); g.fillRect(xx, y, 2, rowH);
        b.fillStyle = '#000'; b.fillRect(xx, y, 3, rowH);
      });
      x += len;
    }
    g.fillStyle = shade(theme.floorLine, -0.08); g.fillRect(0, y, PX, 2);
    b.fillStyle = '#000'; b.fillRect(0, y, PX, 3);
  }
}

function parquet(g, b, theme, r) {
  // basket weave: 0.5 m squares of three strips, turning every other square
  const sq = PX / 4;
  const strip = sq / 3;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const across = (i + j) % 2 === 0;
    for (let k = 0; k < 3; k++) {
      const col = shade(theme.floorColor, (r() - 0.5) * 0.08);
      const [x, y, w, h] = across ? [i * sq, j * sq + k * strip, sq, strip] : [i * sq + k * strip, j * sq, strip, sq];
      g.fillStyle = col; g.fillRect(x, y, w, h);
      grain(g, x, y, w, h, theme.floorColor, r, across ? 'x' : 'y');
      g.strokeStyle = shade(theme.floorLine, -0.1); g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      b.strokeStyle = '#000'; b.lineWidth = 3; b.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }
}

function tiles(g, b, theme, r, size = 0.25) {
  const n = Math.round(2 / size);
  const t = PX / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = i * t; const y = j * t;
    g.fillStyle = shade(theme.floorColor, (r() - 0.5) * 0.035);
    g.fillRect(x, y, t, t);
    // glaze: a soft diagonal highlight + speckles
    const glaze = g.createLinearGradient(x, y, x + t, y + t);
    glaze.addColorStop(0, 'rgba(255,255,255,0.35)'); glaze.addColorStop(0.5, 'rgba(255,255,255,0)'); glaze.addColorStop(1, 'rgba(0,0,0,0.04)');
    g.fillStyle = glaze; g.fillRect(x, y, t, t);
    for (let s = 0; s < 18; s++) { g.fillStyle = `rgba(120,130,135,${0.08 + r() * 0.12})`; g.fillRect(x + r() * t, y + r() * t, 1.5, 1.5); }
  }
  g.fillStyle = theme.floorLine;
  b.fillStyle = '#000';
  for (let i = 0; i <= n; i++) {
    const p = i * t;
    [[p - 3, 0, 6, PX], [0, p - 3, PX, 6]].forEach(([x, y, w, h]) => { g.fillRect(x, y, w, h); b.fillRect(x, y, w, h); });
  }
}

function checker(g, b, theme, r) {
  const n = 8;
  const t = PX / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const dark = (i + j) % 2 === 1;
    g.fillStyle = shade(dark ? theme.floorLine : theme.floorColor, (r() - 0.5) * 0.03);
    g.fillRect(i * t, j * t, t, t);
    // gentle wear in the middle of each tile
    const wear = g.createRadialGradient(i * t + t / 2, j * t + t / 2, 0, i * t + t / 2, j * t + t / 2, t * 0.7);
    wear.addColorStop(0, 'rgba(255,255,255,0.08)'); wear.addColorStop(1, 'rgba(0,0,0,0.03)');
    g.fillStyle = wear; g.fillRect(i * t, j * t, t, t);
  }
  g.fillStyle = 'rgba(117,105,92,0.25)';
  b.fillStyle = '#000';
  for (let i = 0; i <= n; i++) { const p = i * t; g.fillRect(p - 1.5, 0, 3, PX); g.fillRect(0, p - 1.5, PX, 3); b.fillRect(p - 2, 0, 4, PX); b.fillRect(0, p - 2, PX, 4); }
}

const PAINTERS = { planks, parquet, tiles, checker };
const cache = new Map();

/** The 2 × 2 m floor canvases for a room theme: { map, bump } (cached). */
function floorCanvases(theme) {
  const key = `${theme.floor}|${theme.floorColor}|${theme.floorLine}|${theme.plank || ''}`;
  if (cache.has(key)) return cache.get(key);
  const c = canvas(); const g = c.getContext('2d');
  const bc = canvas(); const b = bc.getContext('2d');
  b.fillStyle = '#fff'; b.fillRect(0, 0, PX, PX);
  const r = rng([...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
  (PAINTERS[theme.floor] || planks)(g, b, theme, r);
  // fine grain over everything
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,70,50'},${0.03 + r() * 0.05})`; g.fillRect(r() * PX, r() * PX, 2, 2); }
  const out = { map: c, bump: bc };
  cache.set(key, out);
  return out;
}

const toTex = (img, cols, rows, color) => {
  const t = new THREE.CanvasTexture(img);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(cols / 2, rows / 2);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** Floor textures for a cols × rows room: { map, bump } (dispose them when done). */
export function floorTextures(theme, cols, rows) {
  const { map, bump } = floorCanvases(theme);
  return { map: toTex(map, cols, rows, true), bump: toTex(bump, cols, rows, false) };
}

/* ── walls ────────────────────────────────────────────── */
const WALL_PATTERNS = { plain: 0, dots: 1, subway: 2, panels: 3, beadboard: 4, stripes: 5 };
const wallMats = new Map();

/**
 * A wall material with its pattern worked out from world position (so it runs on
 * across the separate wall pieces around doors). axis: 'x' for back/front walls,
 * 'z' for left/right.
 */
export function wallMaterial(theme, color, emissive, axis) {
  const key = `${theme.wall}|${color}|${emissive}|${axis}|${theme.accent}|${theme.trim}`;
  if (wallMats.has(key)) return wallMats.get(key);
  const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: emissive, roughness: 1 });
  const uniforms = {
    uPattern: { value: WALL_PATTERNS[theme.wall] ?? 0 },
    uAxis: { value: axis === 'x' ? 0 : 1 },
    uAccent: { value: new THREE.Color(theme.accent) },
    uTrim: { value: new THREE.Color(theme.trim) },
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWallPos;\nvarying float vWallUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWallPos = (modelMatrix * vec4(position, 1.0)).xyz;\nvWallUp = abs(normalize(mat3(modelMatrix) * normal).y);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWallPos;
        varying float vWallUp;
        uniform int uPattern; uniform float uAxis; uniform vec3 uAccent; uniform vec3 uTrim;
        float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float line(float v, float at, float w) { return 1.0 - smoothstep(w * 0.5, w, abs(v - at)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wallBase = diffuseColor.rgb;
        {
          float a = uAxis < 0.5 ? vWallPos.x : vWallPos.z;
          float y = vWallPos.y;
          vec3 col = wallBase;
          // faint plaster texture everywhere
          col *= 0.985 + 0.03 * wHash(floor(vec2(a, y) * 90.0));
          if (vWallUp > 0.5) {
            // tops of low walls: plain
          } else if (uPattern == 1) {
            // wallpaper: little dots in a half-drop repeat
            vec2 p = vec2(a, y) / 0.16;
            float row = floor(p.y);
            vec2 f = vec2(fract(p.x + 0.5 * mod(row, 2.0)), fract(p.y)) - 0.5;
            float d = 1.0 - smoothstep(0.06, 0.09, length(f));
            col = mix(col, uAccent, d * 0.5);
          } else if (uPattern == 2 && y < 1.3) {
            // subway tiles to 1.3 m, with a trim on top
            vec2 p = vec2(a / 0.24, y / 0.12);
            p.x += 0.5 * mod(floor(p.y), 2.0);
            vec2 f = fract(p);
            float gx = min(f.x, 1.0 - f.x) * 0.24, gy = min(f.y, 1.0 - f.y) * 0.12;
            float grout = 1.0 - smoothstep(0.003, 0.006, min(gx, gy));
            vec3 tile = vec3(0.985, 0.985, 0.975) * (0.97 + 0.03 * smoothstep(0.0, 1.0, f.y));
            col = mix(tile, mix(tile, uAccent, 0.75), grout);
            col = mix(col, uTrim, step(1.255, y));
          } else if (uPattern == 3 && y < 0.95) {
            // painted panelling below a rail
            float u = fract(a / 0.9);
            float inPanel = step(0.12, y) * step(y, 0.78) * step(0.08, u) * step(u, 0.92);
            float frame = max(line(y, 0.12, 0.012), line(y, 0.78, 0.012)) * step(0.08, u) * step(u, 0.92)
                        + (line(u, 0.08, 0.012) + line(u, 0.92, 0.012)) * step(0.12, y) * step(y, 0.78);
            col = mix(col * 1.03, col * 0.9, clamp(frame, 0.0, 1.0));
            col = mix(col, col * 0.985, inPanel);
            col = mix(col, uTrim, step(0.9, y));
          } else if (uPattern == 4 && y < 1.0) {
            // beadboard
            float u = fract(a / 0.1);
            col *= 1.0 - 0.12 * (1.0 - smoothstep(0.0, 0.08, min(u, 1.0 - u)));
            col = mix(col, uTrim, step(0.95, y));
          } else if (uPattern == 5) {
            // soft wide stripes
            col *= 1.0 - 0.035 * step(0.5, fract(a / 0.5));
          }
          diffuseColor.rgb = col;
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= diffuseColor.rgb / max(wallBase, vec3(0.001));`);
  };
  m.customProgramCacheKey = () => 'mimo-wall';
  wallMats.set(key, m);
  return m;
}
