// Ambient life in the room: dust motes drifting slowly through the light.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM } from '../config/room.js';
import { useGame } from '../game/store.js';

const COUNT = 46;

let dotTex;
function dot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,250,235,1)'); grd.addColorStop(0.4, 'rgba(255,244,220,0.5)'); grd.addColorStop(1, 'rgba(255,244,220,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
  dotTex = new THREE.CanvasTexture(c);
  return dotTex;
}

export default function Ambience({ eyes }) {
  useGame((s) => s.currentRoom); // re-spread when the room (and its size) changes
  const ref = useRef();
  const seeds = useMemo(() => Array.from({ length: COUNT }, (_, i) => {
    const r = (k) => { const x = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); };
    return { x: r(1), y: r(2), z: r(3), sp: 0.02 + r(4) * 0.04, ph: r(5) * 6.28 };
  }), []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(COUNT * 3), 3));
    return g;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const pos = geo.attributes.position;
    const { cols, rows } = ROOM;
    seeds.forEach((s, i) => {
      const y = ((s.y * 2.2 + t * s.sp) % 2.2) + 0.15;
      pos.setXYZ(i, (s.x - 0.5) * (cols - 0.6) + Math.sin(t * 0.3 + s.ph) * 0.15, y, (s.z - 0.5) * (rows - 0.6) + Math.cos(t * 0.25 + s.ph) * 0.15);
    });
    pos.needsUpdate = true;
    if (ref.current) ref.current.material.opacity = 0.55 + Math.sin(t * 0.4) * 0.1;
  });
  return (
    <points ref={ref} geometry={geo} raycast={() => null}>
      <pointsMaterial map={dot()} size={eyes ? 0.035 : 0.05} sizeAttenuation transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} color="#FFF4DC" />
    </points>
  );
}
