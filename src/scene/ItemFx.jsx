// Little moments on furniture: the TV playing, bath bubbles, lamps switching off,
// a record spinning, water from taps, steam, hearts… (see src/config/interactions.js)
//
// Everything here is drawn in the item's own space (origin = footprint centre on
// the floor, front = +Z), inside the item's group, so it moves and turns with it.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { interactionFor } from '../config/interactions.js';
import { furnitureById } from '../config/assets.js';
import { useProps, isOn, CHANNELS } from './interact.js';
import { actor } from './actorState.js';
import { paintChannel, CHANNEL_GLOW } from './tvShows.js';
import { useMusic } from '../audio/music.js';
import { useGame } from '../game/store.js';
import { plantsWilting, choreById } from '../game/logic/chores.js';
import ChoreMess, { HAS_MESS } from './ChoreMess.jsx';
import { ITEM_BOUNDS } from '../config/itemBounds.js';
import { playTv } from '../audio/tv.js';
import { loopNoise, sfx } from '../audio/engine.js';

const now = () => performance.now() / 1000;
const rand = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ── small sprite icons, drawn once ───────────────────── */
const icons = {};
function icon(name) {
  if (icons[name]) return icons[name];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.translate(32, 32);
  if (name === 'heart') {
    g.fillStyle = '#E39A9A';
    g.beginPath(); g.moveTo(0, 20); g.bezierCurveTo(-30, 0, -22, -26, 0, -10); g.bezierCurveTo(22, -26, 30, 0, 0, 20); g.fill();
  } else if (name === 'note') {
    g.fillStyle = '#75695C';
    g.beginPath(); g.ellipse(-8, 14, 10, 7, -0.4, 0, Math.PI * 2); g.fill();
    g.fillRect(0, -22, 4, 36);
    g.beginPath(); g.moveTo(4, -22); g.quadraticCurveTo(20, -16, 16, -2); g.quadraticCurveTo(14, -12, 4, -12); g.fill();
  } else if (name === 'drop') {
    g.fillStyle = '#8FB3C9';
    g.beginPath(); g.moveTo(0, -22); g.quadraticCurveTo(16, 2, 12, 10); g.arc(0, 10, 12, 0, Math.PI); g.quadraticCurveTo(-16, 2, 0, -22); g.fill();
  } else if (name === 'sparkle') {
    g.fillStyle = '#F2D98B';
    g.beginPath();
    for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 26; const a = (i / 8) * Math.PI * 2; g.lineTo(Math.sin(a) * r, Math.cos(a) * r); }
    g.fill();
  } else if (name === 'puff') {
    const grd = g.createRadialGradient(0, 0, 2, 0, 0, 30);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(-32, -32, 64, 64);
  } else if (name === 'bubble') {
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4;
    g.fillStyle = 'rgba(214,232,240,0.35)';
    g.beginPath(); g.arc(0, 0, 24, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(-9, -9, 6, 4, -0.7, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  icons[name] = t;
  return t;
}

/**
 * A loop of sprites drifting up from `at` (notes, steam, bubbles).
 * `on` = keep emitting; particles already out finish their trip.
 */
function Emitter({ at, name, count = 5, life = 2.2, rise = 0.5, spread = 0.08, sway = 0.06, size = 0.09, on = true, opacity = 1 }) {
  const refs = useRef([]);
  const st = useRef({ since: now(), stop: null });
  useEffect(() => { if (on) st.current = { since: now(), stop: null }; else st.current.stop = now(); }, [on]);
  const mat = useMemo(() => Array.from({ length: count }, () => new THREE.SpriteMaterial({ map: icon(name), transparent: true, depthWrite: false })), [name, count]);
  useEffect(() => () => mat.forEach((m) => m.dispose()), [mat]);
  useFrame(() => {
    const t = now();
    const { since, stop } = st.current;
    refs.current.forEach((sp, i) => {
      if (!sp) return;
      const offset = (i / count) * life;
      const age = t - since - offset;
      const cycle = Math.floor(age / life);
      const k = (age - cycle * life) / life;
      const born = since + offset + cycle * life;
      const alive = age >= 0 && (!stop || born < stop);
      sp.visible = alive;
      if (!alive) return;
      const seed = i * 7 + cycle * 13;
      sp.position.set(at[0] + (rand(seed) - 0.5) * spread * 2 + Math.sin(k * 6 + i) * sway, at[1] + k * rise, at[2] + (rand(seed, 2) - 0.5) * spread * 2);
      const s = size * (0.6 + 0.6 * Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5)) * (0.8 + rand(seed, 3) * 0.4);
      sp.scale.set(s, s, s);
      sp.material.opacity = opacity * Math.min(1, k * 6) * (1 - Math.pow(k, 3));
    });
  });
  return mat.map((m, i) => <sprite key={i} ref={(r) => { refs.current[i] = r; }} material={m} visible={false} />);
}

/** A one-off burst of sprites from `at` when `startedAt` changes (hearts, sparkles, splash). */
export function Burst({ at, name, startedAt, count = 6, life = 1.2, up = 0.5, out = 0.18, size = 0.08, gravity = 0 }) {
  const refs = useRef([]);
  const mat = useMemo(() => Array.from({ length: count }, () => new THREE.SpriteMaterial({ map: icon(name), transparent: true, depthWrite: false })), [name, count]);
  useEffect(() => () => mat.forEach((m) => m.dispose()), [mat]);
  useFrame(() => {
    const age = startedAt ? performance.now() / 1000 - startedAt / 1000 : Infinity;
    refs.current.forEach((sp, i) => {
      if (!sp) return;
      const k = age / (life * (0.8 + rand(i, 5) * 0.4));
      sp.visible = k >= 0 && k < 1;
      if (!sp.visible) return;
      const a = (i / count) * Math.PI * 2 + rand(i) * 0.8;
      const r = out * (0.5 + rand(i, 2) * 0.7) * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5);
      const y = up * (0.6 + rand(i, 3) * 0.6) * k - gravity * k * k;
      sp.position.set(at[0] + Math.cos(a) * r, at[1] + y, at[2] + Math.sin(a) * r);
      const s = size * (0.7 + rand(i, 4) * 0.6) * Math.min(1, k * 5);
      sp.scale.set(s, s, s);
      sp.material.opacity = 1 - Math.pow(k, 2);
    });
  });
  return mat.map((m, i) => <sprite key={i} ref={(r) => { refs.current[i] = r; }} material={m} visible={false} />);
}

/* ── TV ───────────────────────────────────────────────── */
function TvFx({ def, on, channel }) {
  const { at, size } = def.screen;
  const canvas = useMemo(() => { const c = document.createElement('canvas'); c.width = 320; c.height = 180; return c; }, []);
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t; }, [canvas]);
  useEffect(() => () => tex.dispose(), [tex]);
  const light = useRef();
  const st = useRef({ last: 0, switchedAt: now(), channel });
  useEffect(() => { st.current.switchedAt = now(); st.current.channel = channel; }, [channel, on]);
  useFrame(() => {
    if (!on) return;
    const t = now();
    if (t - st.current.last < 1 / 24) return; // 24 fps is plenty
    st.current.last = t;
    paintChannel(canvas.getContext('2d'), channel % CHANNELS, t, t - st.current.switchedAt);
    tex.needsUpdate = true;
    if (light.current) light.current.intensity = 0.55 + Math.sin(t * 3.1) * 0.08 + Math.sin(t * 7.3) * 0.05;
  });
  if (!on) return null;
  return (
    <group>
      <mesh position={[at[0], at[1], at[2] + 0.002]} raycast={() => null}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[at[0], at[1], at[2] + 0.6]} color={CHANNEL_GLOW[channel % CHANNELS]} intensity={0.55} distance={2.6} decay={2} />
    </group>
  );
}

/* ── Lamps & candles ──────────────────────────────────── */
function useGlowMaterials(root) {
  // this lamp's own copies of its glowing materials, so switching one off leaves the rest alone
  return useMemo(() => {
    const out = [];
    root?.traverse((o) => {
      if (!o.isMesh) return;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      const swapped = list.map((m) => {
        const glows = /glow/i.test(m.name) || /glow/i.test(o.name) || (m.emissive && m.emissiveIntensity > 0.2 && m.emissive.getHex() !== 0);
        if (!glows) return m;
        const c = m.clone();
        out.push({ m: c, intensity: m.emissiveIntensity, color: m.color.clone(), emissive: m.emissive.clone() });
        return c;
      });
      o.material = Array.isArray(o.material) ? swapped : swapped[0];
    });
    return out;
  }, [root]);
}

function LightFx({ p, def, on, root, castLight }) {
  const item = furnitureById[p.itemId];
  const glows = useGlowMaterials(root);
  const light = useRef();
  const flame = useRef();
  useEffect(() => {
    glows.forEach(({ m, intensity, color, emissive }) => {
      m.emissiveIntensity = on ? intensity : 0;
      m.color.copy(color).multiplyScalar(on ? 1 : 0.82);
      if (!on && emissive.getHex() === 0) m.emissive.set(0x000000);
    });
  }, [on, glows]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (def.flame && light.current) light.current.intensity = (item.light.intensity ?? 1.4) * (0.82 + Math.sin(t * 11) * 0.08 + Math.sin(t * 17.3) * 0.06 + rand(Math.floor(t * 12)) * 0.08);
    if (flame.current) {
      const f = 1 + Math.sin(t * 13) * 0.12 + Math.sin(t * 21) * 0.06;
      flame.current.scale.set(0.9 / f, f, 0.9 / f);
      flame.current.rotation.z = Math.sin(t * 5) * 0.12;
    }
  });
  const l = item.light;
  return (
    <group>
      {on && castLight && <pointLight ref={light} position={[0, l.y, 0]} color={l.color} intensity={l.intensity ?? 1.4} distance={l.distance ?? 3.2} decay={2} />}
      {on && def.flame && (
        <group position={def.flame}>
          <mesh ref={flame} position={[0, 0.018, 0]} raycast={() => null}>
            <sphereGeometry args={[0.012, 12, 10]} />
            <meshBasicMaterial color="#FFD27A" toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ── Record player ────────────────────────────────────── */
function MusicFx({ def, on }) {
  const disc = useRef();
  const spin = useRef(0);
  useFrame((_, dt) => {
    spin.current += (on ? 1 : 0) * dt * 3.5;
    if (disc.current) disc.current.rotation.y = -spin.current;
  });
  const { at, r } = def.disc;
  return (
    <group>
      {on && (
        <group ref={disc} position={at}>
          <mesh raycast={() => null}><cylinderGeometry args={[r, r, 0.004, 36]} /><meshStandardMaterial color="#1E1B19" roughness={0.35} /></mesh>
          <mesh position={[0, 0.0025, 0]} raycast={() => null}><cylinderGeometry args={[r * 0.36, r * 0.36, 0.002, 24]} /><meshStandardMaterial color="#D6B4B0" /></mesh>
          <mesh position={[r * 0.18, 0.0035, 0]} raycast={() => null}><boxGeometry args={[r * 0.22, 0.001, 0.008]} /><meshStandardMaterial color="#FFFDF8" /></mesh>
        </group>
      )}
      <Emitter at={[at[0], at[1] + 0.12, at[2]]} name="note" on={on} count={4} life={2.6} rise={0.6} sway={0.08} size={0.075} />
    </group>
  );
}

/* ── Water: shower, taps ──────────────────────────────── */
function Streams({ from, to, count = 26, spread = 0.07, on }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const fall = from[1] - to;
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    const t = now();
    for (let i = 0; i < count; i++) {
      const k = ((t * 2.4 + rand(i) * 4) % 1);
      dummy.position.set(from[0] + (rand(i, 2) - 0.5) * spread * 2 * (0.4 + k), from[1] - k * fall, from[2] + (rand(i, 3) - 0.5) * spread * 2 * (0.4 + k));
      dummy.scale.setScalar(on ? 1 : 0);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[null, null, count]} raycast={() => null}>
      <boxGeometry args={[0.009, 0.11, 0.009]} />
      <meshBasicMaterial color="#B5D3E3" transparent opacity={0.9} depthWrite={false} />
    </instancedMesh>
  );
}

function ShowerFx({ def, on }) {
  const [x, y, z] = def.head;
  return (
    <group>
      <Streams from={[x, y - 0.03, z]} to={def.floor} on={on} spread={0.09} count={44} />
      <Emitter at={[x + 0.15, 1.1, z + 0.2]} name="puff" on={on} count={6} life={3.2} rise={0.9} spread={0.2} size={0.45} opacity={0.5} />
    </group>
  );
}

function TapFx({ def, pulseAt }) {
  const stream = useRef();
  const ring = useRef();
  const [x, y, z] = def.spout;
  const h = y - def.basin;
  useFrame(() => {
    const age = pulseAt ? now() - pulseAt / 1000 : Infinity;
    const running = age >= 0 && age < def.secs;
    const k = running ? Math.min(1, age / 0.15) * Math.min(1, (def.secs - age) / 0.3) : 0;
    if (stream.current) {
      stream.current.visible = k > 0.01;
      stream.current.scale.set(k, 1, k);
      stream.current.material.opacity = 0.65 + Math.sin(age * 30) * 0.08;
    }
    if (ring.current) {
      ring.current.visible = k > 0.01;
      const r = 1 + ((age * 2) % 1) * 1.6;
      ring.current.scale.set(r, r, r);
      ring.current.material.opacity = 0.6 * (1 - ((age * 2) % 1)) * k;
    }
  });
  return (
    <group>
      <mesh ref={stream} position={[x, def.basin + h / 2, z]} visible={false} raycast={() => null}>
        <cylinderGeometry args={[0.008, 0.011, h, 10]} />
        <meshBasicMaterial color="#CFE3EE" transparent opacity={0.7} depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position={[x, def.basin + 0.004, z]} visible={false} raycast={() => null}>
        <ringGeometry args={[0.02, 0.028, 24]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <Burst at={[x, def.basin + 0.02, z + 0.05]} name="bubble" startedAt={pulseAt} count={4} life={2.2} up={0.35} out={0.12} size={0.05} />
    </group>
  );
}

/* ── Stove ────────────────────────────────────────────── */
function StoveFx({ def, on }) {
  const mat = useRef();
  useFrame(({ clock }) => {
    if (mat.current) mat.current.opacity = on ? 0.75 + Math.sin(clock.elapsedTime * 4) * 0.1 : 0;
  });
  return (
    <group>
      {def.burners.map(([bx, bz], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[bx, def.hob + 0.002, bz]} raycast={() => null}>
          <ringGeometry args={[0.045, 0.085, 28]} />
          <meshBasicMaterial ref={i === 0 ? mat : undefined} color="#F08A5D" transparent opacity={on ? 0.75 : 0} toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
      {on && <pointLight position={[0, def.hob + 0.15, -0.18]} color="#FFB37A" intensity={0.5} distance={1.4} decay={2} />}
      <Emitter at={def.pot} name="puff" on={on} count={5} life={2.6} rise={0.7} spread={0.05} size={0.22} opacity={0.65} />
    </group>
  );
}

/* ── Bath: foam that bobs, bubbles that float up, a splash ── */
function BathFx({ def, pulseAt }) {
  const { y, w, d } = def.water;
  const foam = useRef([]);
  const blobs = useMemo(() => Array.from({ length: 9 }, (_, i) => ({
    x: (rand(i) - 0.5) * w * 0.8, z: (rand(i, 2) - 0.5) * d * 0.7, r: 0.035 + rand(i, 3) * 0.035, ph: rand(i, 4) * 6,
  })), [w, d]);
  useFrame(() => {
    const t = now();
    const splash = pulseAt ? Math.max(0, 1 - (t - pulseAt / 1000) / 1.2) : 0;
    foam.current.forEach((m, i) => {
      if (!m) return;
      const b = blobs[i];
      m.position.set(b.x + Math.sin(t * 0.3 + b.ph) * 0.06, y + Math.sin(t * 1.4 + b.ph) * 0.006 + splash * Math.abs(Math.sin(t * 14 + i)) * 0.05, b.z + Math.cos(t * 0.25 + b.ph) * 0.04);
      const s = 1 + Math.sin(t * 0.9 + b.ph) * 0.12 + splash * 0.4;
      m.scale.set(s, s * 0.65, s);
    });
  });
  return (
    <group>
      {blobs.map((b, i) => (
        <mesh key={i} ref={(r) => { foam.current[i] = r; }} raycast={() => null}>
          <sphereGeometry args={[b.r, 14, 10]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
        </mesh>
      ))}
      <Emitter at={[-0.15, y + 0.03, 0]} name="bubble" count={6} life={3.4} rise={0.55} spread={0.45} sway={0.05} size={0.05} />
      <Burst at={[0, y + 0.02, 0.05]} name="drop" startedAt={pulseAt} count={14} life={1.3} up={1.1} out={0.6} size={0.075} gravity={1.0} />
      <Burst at={[0.2, y + 0.04, 0]} name="bubble" startedAt={pulseAt} count={10} life={2.8} up={0.7} out={0.4} size={0.085} />
    </group>
  );
}

/* ── Toilet flush: the water swirls ───────────────────── */
let swirlTex;
function swirl() {
  if (swirlTex) return swirlTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.translate(64, 64);
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineCap = 'round';
  for (let arm = 0; arm < 3; arm++) {
    g.lineWidth = 7;
    g.beginPath();
    for (let i = 0; i <= 40; i++) { const k = i / 40; const a = arm * (Math.PI * 2 / 3) + k * 4; g.lineTo(Math.cos(a) * k * 58, Math.sin(a) * k * 58); }
    g.stroke();
  }
  swirlTex = new THREE.CanvasTexture(c);
  return swirlTex;
}
function FlushFx({ def, pulseAt }) {
  const ref = useRef();
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    const age = pulseAt ? now() - pulseAt / 1000 : Infinity;
    const k = age / 1.8;
    m.visible = k >= 0 && k < 1;
    if (!m.visible) return;
    m.rotation.z = age * 9;
    const s = 1 - k * 0.6;
    m.scale.set(s, s, s);
    m.material.opacity = Math.min(1, k * 8) * (1 - k);
  });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} position={[def.water[0], def.water[1] + 0.002, def.water[2]]} scale-y={1.22} visible={false} raycast={() => null}>
      <circleGeometry args={[def.r * 0.9, 32]} />
      <meshBasicMaterial map={swirl()} transparent depthWrite={false} />
    </mesh>
  );
}

/* ── Boop: a squish and a few hearts / drops / sparkles ── */
function BoopFx({ def, pulseAt, root }) {
  useFrame(() => {
    if (!root || def.still) return;
    const age = pulseAt ? now() - pulseAt / 1000 : Infinity;
    const w = root.userData.wilt ?? 1; // a forgotten plant droops (WiltFx)
    if (age < 0 || age > 0.9) { root.scale.set(1 + (1 - w) * 0.35, w, 1 + (1 - w) * 0.35); return; }
    const k = age / 0.9;
    const s = w * (1 + Math.sin(k * Math.PI * 3) * (def.soft ? 0.06 : 0.16) * (1 - k));
    root.scale.set(1 + (1 - s) * 0.5, s, 1 + (1 - s) * 0.5);
  });
  const name = { hearts: 'heart', drops: 'drop', sparkles: 'sparkle' }[def.particle] || 'heart';
  return <Burst at={[0, def.top, def.still ? 0.08 : 0]} name={name} startedAt={pulseAt} count={def.particle === 'drops' ? 7 : 5} life={1.3} up={def.particle === 'drops' ? -0.05 : 0.45} out={0.14} size={0.07} gravity={def.particle === 'drops' ? 0.25 : 0} />;
}

/* ── Kettle / coffee: a puff of steam ─────────────────── */
function SteamFx({ def, pulseAt }) {
  return (
    <>
      <Burst at={[0, def.top, def.front || 0]} name="puff" startedAt={pulseAt} count={6} life={2.2} up={0.55} out={0.06} size={0.18} />
      <Burst at={[0, def.top + 0.05, def.front || 0]} name="heart" startedAt={pulseAt} count={2} life={1.6} up={0.5} out={0.1} size={0.06} />
    </>
  );
}

/* ── Globe: give it a spin ────────────────────────────── */
function SpinFx({ def, pulseAt, root }) {
  const spinner = useMemo(() => root?.getObjectByName('spinner'), [root]);
  const base = useRef(0);
  useFrame((_, dt) => {
    if (!spinner) return;
    const age = pulseAt ? now() - pulseAt / 1000 : Infinity;
    const speed = age >= 0 && age < 3 ? 14 * Math.pow(1 - age / 3, 2) : 0;
    base.current += speed * dt;
    spinner.rotation.y = base.current;
  });
  return <Burst at={[0, def.top, 0]} name="sparkle" startedAt={pulseAt} count={4} life={1.2} up={0.25} out={0.16} size={0.05} />;
}

/* ── Wall clock: the hands show the real time ─────────── */
function ClockFx({ root }) {
  const hands = useMemo(() => ['hand_hour', 'hand_minute', 'hand_second'].map((n) => root?.getObjectByName(n)), [root]);
  useFrame(() => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000;
    const m = d.getMinutes() + s / 60;
    const h = (d.getHours() % 12) + m / 60;
    const [hh, mm, ss] = hands;
    if (hh) hh.rotation.z = -(h / 12) * Math.PI * 2;
    if (mm) mm.rotation.z = -(m / 60) * Math.PI * 2;
    if (ss) ss.rotation.z = -(Math.floor(s) / 60) * Math.PI * 2;
  });
  return null;
}

/* ── Bed: squashes while you bounce on it ─────────────── */
function BounceFx({ p, root }) {
  useFrame(() => {
    if (!root) return;
    const k = actor.bounce.uid === p.uid ? actor.bounce.squash : 0;
    root.scale.set(1 + k * 0.025, 1 - k * 0.07, 1 + k * 0.025);
  });
  return null;
}

/* ── Plants sway a little, all the time ───────────────── */
function SwayFx({ p, root }) {
  const ph = useMemo(() => rand(p.uid.length, p.uid.charCodeAt(p.uid.length - 1)) * 6, [p.uid]);
  useFrame(({ clock }) => {
    if (!root) return;
    const t = clock.elapsedTime;
    root.rotation.z = Math.sin(t * 1.1 + ph) * 0.025;
    root.rotation.x = Math.sin(t * 0.8 + ph * 1.3) * 0.018;
  });
  return null;
}

const swaysFor = (itemId) => itemId === 'set02_potted_plant' || furnitureById[itemId]?.plant;
const CLOCKS = new Set(['mimo_wall_clock']);


/* ── Sound ────────────────────────────────────────────── */
// Things that keep sounding while they're on (TV, shower, stove) get quieter as you
// walk away; one-off moments (a splash, a flush, steam) play once when they happen.
const LOOP_SOUND = {
  tv: (ch) => playTv(ch),
  shower: () => loopNoise({ type: 'bandpass', freq: 2600, q: 0.5, gain: 0.09, wobble: 0.6 }),
  stove: () => loopNoise({ type: 'highpass', freq: 3800, q: 0.3, gain: 0.05, wobble: 4 }),
};
const PULSE_SOUND = { bath: 'splash', flush: 'flush', steam: 'steam', spin: 'whoosh', boop: 'hug' };
const nearness = (d) => Math.max(0.12, Math.min(1, 1.15 - d / 6));

function ItemSound({ def, on, channel, pulseAt }) {
  const anchor = useRef();
  const loop = useRef(null);
  const world = useMemo(() => new THREE.Vector3(), []);
  const level = () => {
    if (!anchor.current) return 1;
    anchor.current.getWorldPosition(world);
    return nearness(Math.hypot(world.x - actor.pos[0], world.z - actor.pos[1]));
  };
  // loops: start when switched on, restart on a new channel, stop when off / gone
  useEffect(() => {
    const make = LOOP_SOUND[def.fx];
    if (!make || !on) return undefined;
    const h = make(channel % CHANNELS);
    h.level(level());
    loop.current = h;
    return () => { h.stop(); loop.current = null; };
  }, [def.fx, on, channel]); // eslint-disable-line react-hooks/exhaustive-deps
  // one-off sounds, only for pulses that just happened (not ones remembered from before)
  useEffect(() => {
    if (!pulseAt || performance.now() - pulseAt > 1500) return undefined;
    if (def.fx === 'tap') {
      const h = loopNoise({ type: 'bandpass', freq: 1800, q: 0.6, gain: 0.08 * level(), wobble: 0.8 });
      const t = setTimeout(() => h.stop(), (def.secs || 3) * 1000);
      return () => { clearTimeout(t); h.stop(); };
    }
    const name = def.particle === 'drops' ? 'plop' : PULSE_SOUND[def.fx];
    if (name) sfx(name);
    return undefined;
  }, [pulseAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const acc = useRef(0);
  useFrame((_, dt) => {
    if (!loop.current) return;
    acc.current += dt;
    if (acc.current < 0.15) return;
    acc.current = 0;
    loop.current.level(level());
  });
  return <group ref={anchor} />;
}

/** The effects for one placed item (null if it has none). `root` = the model's group. */
export default function ItemFx({ p, root, castLight }) {
  const def = interactionFor(p.itemId);
  const toggled = useProps((s) => s.toggled[p.uid]);
  const channel = useProps((s) => s.channel[p.uid] || 0);
  const pulseAt = useProps((s) => s.pulses[p.uid]);
  const musicOn = useMusic((s) => s.playing);
  const on = def?.fx === 'music' ? musicOn : isOn(p.uid, p.itemId, { [p.uid]: toggled });
  const sway = swaysFor(p.itemId) && <SwayFx p={p} root={root} />;
  const clock = CLOCKS.has(p.itemId) && <ClockFx root={root} />;
  // to-dos: a shine when one is done here; dirty dishes waiting by the kitchen sink
  const sparkleAt = useProps((s) => s.sparkles?.[p.uid]);
  // a to-do waiting here: what it looks like until it's done (level 2 = forgotten, worse)
  const need = useGame((s) => {
    const t = s.chores?.list?.find((x) => !x.done && HAS_MESS.has(x.id) && Array.isArray(choreById[x.id]?.items) && choreById[x.id].items.includes(p.itemId));
    return t ? `${t.id}:${t.forgot ? 2 : 1}` : null;
  });
  const [needId, needLevel] = need ? [need.split(':')[0], Number(need.split(':')[1])] : [null, 0];
  const wilting = useGame((s) => def?.particle === 'drops' && plantsWilting(s.chores?.list));
  const b = ITEM_BOUNDS[p.itemId] || [0.6, 0.6, 0.6, 0, 0];
  const chore = (
    <>
      {sparkleAt && <Burst at={[b[3], Math.min(b[2], 1.4) * 0.85, b[4]]} name="sparkle" startedAt={sparkleAt} count={9} life={1.5} up={0.4} out={Math.max(0.25, b[0] * 0.35)} size={0.09} />}
      {needId && <ChoreMess choreId={needId} uid={p.uid} bounds={b} top={MESS_TOP[p.itemId] ?? def?.top} level={needLevel} extra={needId === 'dust_tv' && def?.screen ? <DustyScreen screen={def.screen} level={needLevel} /> : null} />}
      {def?.particle === 'drops' && <WiltFx root={root} droop={wilting ? 0.75 : needId === 'water_plant' ? 0.9 : 1} />}
    </>
  );
  if (!def) return <>{sway}{clock}{chore}</>;
  const props = { p, def, on, channel, pulseAt, root, castLight };
  const Fx = {
    tv: TvFx, light: LightFx, music: MusicFx, shower: ShowerFx, stove: StoveFx,
    bath: BathFx, tap: TapFx, flush: FlushFx, boop: BoopFx, steam: SteamFx, spin: SpinFx,
  }[def.fx];
  return (
    <>
      {def.kind === 'bounce' && <BounceFx p={p} root={root} />}
      {Fx && <Fx {...props} />}
      {def.fx !== 'music' && def.fx !== 'light' && <ItemSound def={def} on={on} channel={channel} pulseAt={pulseAt} />}
      {sway}
      {clock}
      {chore}
    </>
  );
}

/** A forgotten plant slowly droops (BoopFx applies it), and perks up once watered. */
function WiltFx({ root, droop }) {
  useFrame((_, dt) => {
    if (!root) return;
    const w = root.userData.wilt ?? 1;
    root.userData.wilt = w + (droop - w) * Math.min(1, dt * (droop < w ? 0.8 : 3));
  });
  return null;
}

/** Where things sit on an item, when it isn't simply the top of its box. */
const MESS_TOP = { basic_kitchen_sink: 0.9, basic_sink: 0.8, basic_stove: 0.876, basic_sofa: 0.47, set01_bean_couch: 0.4, set03_l_couch: 0.44, basic_tv_stand: 0.55, set03_tv: 0.45, basic_office_desk: 0.75 };

/** A grey film of dust over a TV screen. */
function DustyScreen({ screen, level }) {
  const { at, size } = screen;
  return (
    <mesh position={[at[0], at[1], at[2] + 0.012]}>
      <planeGeometry args={size} />
      <meshStandardMaterial color="#D8D2C7" transparent opacity={0.55 + level * 0.2} roughness={1} depthWrite={false} />
    </mesh>
  );
}

