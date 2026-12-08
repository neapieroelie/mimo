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
  const st = useRef({ t0: 0, last: move });
  useFrame(({ clock }) => {
    const B = rig.bones;
    const R = rig.rest;
    const t = clock.elapsedTime;
    if (st.current.last !== move) { st.current = { t0: t, last: move }; }
    const k = t - st.current.t0;
    for (const [name, b] of Object.entries(B)) { b.rotation.set(0, 0, 0); b.position.copy(R[name]); }
    let y = 0;
    let spin = Math.sin(t * 0.5) * 0.12;
    const breathe = Math.sin(t * 1.8);
    B.chest.rotation.x = breathe * 0.02;
    if (move === 'wave') {
      // right hand up and waving, a little lean
      B.upperArm_R.rotation.z = -1.95;
      B.upperArm_R.rotation.x = -0.35;
      B.lowerArm_R.rotation.z = -0.15 + Math.sin(k * 9) * 0.5;
      B.upperArm_L.rotation.x = 0.15;
      B.spine.rotation.z = 0.08;
      B.head.rotation.z = 0.12 + Math.sin(k * 3) * 0.04;
    } else if (move === 'dance') {
      const beat = k * Math.PI * 2 * 1.9; // ~114 bpm
      y = Math.abs(Math.sin(beat / 2)) * 0.05;
      B.hips.rotation.y = Math.sin(beat / 2) * 0.35;
      B.hips.position.y += -Math.abs(Math.sin(beat / 2)) * 0.02;
      B.spine.rotation.z = Math.sin(beat / 2) * 0.15;
      B.head.rotation.z = -Math.sin(beat / 2) * 0.2;
      B.head.rotation.x = Math.sin(beat) * 0.08;
      const up = Math.sin(beat / 2) > 0;
      B.upperArm_L.rotation.z = up ? 2.1 : 0.6;
      B.upperArm_R.rotation.z = up ? -0.6 : -2.1;
      B.lowerArm_L.rotation.x = -0.6;
      B.lowerArm_R.rotation.x = -0.6;
      B.thigh_L.rotation.x = up ? -0.35 : 0;
      B.shin_L.rotation.x = up ? 0.6 : 0;
      B.thigh_R.rotation.x = up ? 0 : -0.35;
      B.shin_R.rotation.x = up ? 0 : 0.6;
      spin = Math.sin(beat / 4) * 0.3;
    } else if (move === 'twirl') {
      spin = k * 4.5;
      B.upperArm_L.rotation.z = 1.3;
      B.upperArm_R.rotation.z = -1.3;
      y = Math.abs(Math.sin(k * 4.5)) * 0.03;
      B.head.rotation.x = -0.1;
    } else if (move === 'cheer') {
      const hop = Math.abs(Math.sin(k * 5));
      y = hop * 0.12;
      B.upperArm_L.rotation.z = 2.6 + Math.sin(k * 10) * 0.15;
      B.upperArm_R.rotation.z = -2.6 - Math.sin(k * 10) * 0.15;
      B.thigh_L.rotation.x = -hop * 0.5; B.shin_L.rotation.x = hop * 0.9;
      B.thigh_R.rotation.x = -hop * 0.5; B.shin_R.rotation.x = hop * 0.9;
      B.head.rotation.x = -0.15;
    }
    if (outer.current) { outer.current.position.y = y; outer.current.rotation.y = spin; }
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
