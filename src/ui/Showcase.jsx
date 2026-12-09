// The character on the pause / start screen: big, on the right, waving or
// dancing, wearing your look and outfit. Its own little 3D view.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, ContactShadows } from '@react-three/drei';
import { useGame } from '../game/store.js';
import { CHARACTER, CLOTHING, PET } from '../config/assets.js';
import { FACES } from '../config/look.js';
import { resolveAsset } from '../config/assetUrl.js';
import { rigCharacter } from '../scene/autoRig.js';
import { applyLook } from '../scene/look.js';
import { useModel } from '../scene/Model.jsx';

export const MOVES = [
  { id: 'wave', label: 'Wave' },
  { id: 'dance', label: 'Dance' },
  { id: 'twirl', label: 'Twirl' },
  { id: 'cheer', label: 'Cheer' },
];

function setMorph(root, key, value) {
  root.traverse((o) => {
    if (o.morphTargetDictionary && o.name.startsWith('Face')) {
      const i = o.morphTargetDictionary[key];
      if (i !== undefined) o.morphTargetInfluences[i] = value;
    }
  });
}

const ZERO = [0, 0, 0];
const wave01 = (x) => 0.5 - 0.5 * Math.cos(x); // 0 → 1 → 0, smooth at both ends

/**
 * The pose for a move at time k (seconds since it started): joint → [x, y, z]
 * rotations, plus a hop height and a turn. Everything is a smooth curve of time.
 */
function poseFor(move, k, t) {
  const breathe = Math.sin(t * 1.7);
  const P = {
    chest: [breathe * 0.02, 0, 0],
    upperArm_L: [0.05, 0, 0.12], upperArm_R: [0.05, 0, -0.12],
    head: [0, Math.sin(t * 0.6) * 0.06, 0],
  };
  let y = 0;
  let spin = Math.sin(t * 0.45) * 0.1;
  if (move === 'wave') {
    const w = Math.sin(k * 4.6); // a relaxed wave, a bit under once a second
    // the right arm up and out to the side, the forearm swinging like a wiper
    P.upperArm_R = [0, 0, -1.6];
    P.lowerArm_R = [0, 0, -0.35 + w * 0.35];
    P.spine = [0, 0, -0.05];
    P.head = [0.02, -0.12, 0.08 + w * 0.02];
    P.upperArm_L = [0.08, 0, 0.18];
    spin = -0.12;
  } else if (move === 'dance') {
    // a little bop: sway side to side on the beat, elbows bent, fists pumping
    const b = k * Math.PI * 2 * 1.6; // ~96 bpm
    const side = Math.sin(b / 2);
    const bounce = wave01(b);
    y = bounce * 0.025;
    P.hips = [0, side * 0.18, 0];
    P.spine = [0.03, -side * 0.08, side * 0.08];
    P.head = [0.04 + bounce * 0.06, side * 0.1, -side * 0.1];
    P.upperArm_L = [-0.25 - 0.3 * side, 0, 0.08];
    P.upperArm_R = [-0.25 + 0.3 * side, 0, -0.08];
    P.lowerArm_L = [-1.25 - 0.2 * bounce, 0, 0];
    P.lowerArm_R = [-1.25 - 0.2 * bounce, 0, 0];
    P.thigh_L = [-0.16 * bounce - 0.12 * Math.max(0, side), 0, 0];
    P.shin_L = [0.3 * bounce + 0.2 * Math.max(0, side), 0, 0];
    P.thigh_R = [-0.16 * bounce - 0.12 * Math.max(0, -side), 0, 0];
    P.shin_R = [0.3 * bounce + 0.2 * Math.max(0, -side), 0, 0];
    spin = side * 0.3;
  } else if (move === 'twirl') {
    const r = Math.min(1, k / 0.6); // speed up gently
    spin = (k - 0.3 * r) * 3.4 * r;
    y = wave01(k * 6.8) * 0.02;
    P.upperArm_L = [0, 0, 1.25];
    P.upperArm_R = [0, 0, -1.25];
    P.lowerArm_L = [0, 0, 0.25];
    P.lowerArm_R = [0, 0, -0.25];
    P.head = [-0.12, 0, 0.08];
  } else if (move === 'cheer') {
    // hop, hop, arms up in a V
    const hop = wave01(k * 7);
    const pump = Math.sin(k * 7) * 0.12;
    y = Math.pow(hop, 1.5) * 0.07;
    P.upperArm_L = [-0.15, 0, 1.55 + pump];
    P.upperArm_R = [-0.15, 0, -1.55 - pump];
    P.lowerArm_L = [0, 0, 0.45];
    P.lowerArm_R = [0, 0, -0.45];
    P.thigh_L = [-0.3 * (1 - hop), 0, 0]; P.shin_L = [0.5 * (1 - hop), 0, 0];
    P.thigh_R = [-0.3 * (1 - hop), 0, 0]; P.shin_R = [0.5 * (1 - hop), 0, 0];
    P.head = [-0.12, 0, 0];
    spin = 0;
  }
  return { pose: P, y, spin };
}

function Dancer({ move }) {
  const outfit = useGame((s) => s.outfit);
  const look = useGame((s) => s.look);
  const { scene: base } = useGLTF(resolveAsset(CHARACTER.base));
  const clothes = useGLTF(CLOTHING.map((c) => resolveAsset(c.file)));
  const rig = useMemo(() => {
    const worn = ['top', 'bottom', 'shoes']
      .map((slot) => outfit[slot] && CLOTHING.findIndex((c) => c.id === outfit[slot]))
      .filter((i) => i !== null && i !== undefined && i >= 0)
      .map((i) => clothes[i].scene);
    return rigCharacter([base, ...worn]);
  }, [base, clothes, outfit.top, outfit.bottom, outfit.shoes]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { applyLook(rig, look); }, [rig, look]);
  useEffect(() => {
    const rest = FACES.find((f) => f.id === look?.face)?.morphs || {};
    CHARACTER.expressions.forEach((k) => setMorph(rig.group, k, rest[k] || 0));
    // dancing makes anyone smile a little
    if (move === 'dance' || move === 'cheer') setMorph(rig.group, 'happy', Math.max(0.7, rest.happy || 0));
  }, [rig, look?.face, move]);

  const outer = useRef();
  const st = useRef({ t0: 0, last: null, pose: {}, y: 0, spin: 0 });
  useFrame(({ clock }, delta) => {
    const B = rig.bones;
    const R = rig.rest;
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 1 / 20);
    const s = st.current;
    if (s.last !== move) { s.t0 = t; s.last = move; }
    const { pose, y, spin } = poseFor(move, t - s.t0, t);
    // every joint eases toward its pose, so moves blend instead of snapping
    const ease = 1 - Math.exp(-dt * 5); // softer: moves glide into each other
    for (const [name, b] of Object.entries(B)) {
      const want = pose[name] || ZERO;
      const cur = s.pose[name] || (s.pose[name] = [0, 0, 0]);
      for (let i = 0; i < 3; i++) cur[i] += (want[i] - cur[i]) * ease;
      b.rotation.set(cur[0], cur[1], cur[2]);
      b.position.copy(R[name]);
    }
    s.y += (y - s.y) * (1 - Math.exp(-dt * 12));
    let d = spin - s.spin; // turn the short way round
    d = Math.atan2(Math.sin(d), Math.cos(d));
    s.spin += d * (move === 'twirl' ? 1 - Math.exp(-dt * 10) : ease);
    if (outer.current) { outer.current.position.y = s.y; outer.current.rotation.y = s.spin; }
  });
  return <group ref={outer}><primitive object={rig.group} /></group>;
}

function Capy({ move }) {
  const root = useModel(PET.file);
  // the happy capybara: apple and blush, no bandage or tears
  useEffect(() => {
    const props = Object.values(PET.props);
    root.traverse((o) => {
      if (o.morphTargetDictionary && o.name.startsWith('Capy_Face')) PET.moods.forEach((m) => { const i = o.morphTargetDictionary[m]; if (i !== undefined) o.morphTargetInfluences[i] = m === 'happy' ? 1 : 0; });
      if (!o.isMesh) return;
      const match = props.filter((pre) => o.name.startsWith(pre)).sort((x, y) => y.length - x.length)[0];
      if (match) o.visible = match === 'Capy_Apple' || match === 'Capy_Blush';
    });
  }, [root]);
  const ref = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!ref.current) return;
    const excited = move === 'dance' || move === 'cheer';
    ref.current.position.y = excited ? Math.abs(Math.sin(t * 6)) * 0.08 : Math.max(0, Math.sin(t * 1.6)) * 0.015;
    ref.current.rotation.z = excited ? Math.sin(t * 6) * 0.08 : 0;
  });
  return <group ref={ref} position={[0.52, 0, 0.15]} rotation-y={-0.5} scale={1.25}><primitive object={root} /></group>;
}

/** The showcase, with move buttons underneath. */
export default function Showcase({ initial = 'wave' }) {
  const [move, setMove] = useState(initial);
  // say hello, then dance
  useEffect(() => {
    if (initial !== 'wave') return undefined;
    const id = setTimeout(() => setMove((m) => (m === 'wave' ? 'dance' : m)), 3200);
    return () => clearTimeout(id);
  }, [initial]);
  return (
    <div className="showcase">
      <div className="showcase-stage">
        <Canvas shadows flat dpr={[1, 2]} camera={{ position: [0.35, 0.75, 2.6], fov: 32 }} gl={{ alpha: true, antialias: true }}
          onCreated={({ camera }) => camera.lookAt(0.12, 0.5, 0)}>
          <hemisphereLight args={['#fff6ea', '#d9c8a8', 1.25]} />
          <directionalLight position={[2, 4, 3]} intensity={1.5} color="#fff1dd" castShadow />
          <Suspense fallback={null}>
            <Dancer move={move} />
            <Capy move={move} />
          </Suspense>
          <ContactShadows position={[0, 0, 0]} scale={3} blur={2.2} opacity={0.3} far={1.5} />
        </Canvas>
      </div>
      <div className="showcase-moves" role="group" aria-label="Make your character move">
        {MOVES.map((m) => <button key={m.id} className={`move-chip ${move === m.id ? 'on' : ''}`} aria-pressed={move === m.id} onClick={() => setMove(m.id)}>{m.label}</button>)}
      </div>
    </div>
  );
}
