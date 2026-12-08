// ⚠️ PLACEHOLDER ROOM — built in code because no room model was supplied.
// Replace with the team's room GLB: set PLACEHOLDERS.roomShell.file in
// src/config/assets.js and render it here instead (floor top must sit at y=0,
// room centred on 0,0, back wall at z = -rows/2, left wall at x = -cols/2).
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ROOM, EYES } from '../config/room.js';
import { DOOR, OPEN_PLAN } from '../config/rooms.js';
import { PLACEHOLDERS } from '../config/assets.js';
import { Model } from './Model.jsx';

function floorTexture(theme, cols = ROOM.cols, rows = ROOM.rows) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = theme.floorColor;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = theme.floorLine;
  if (theme.floor === 'tiles') {
    // small square tiles with grout (bathroom)
    g.lineWidth = 4;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    }
  } else if (theme.floor === 'checker') {
    // checkerboard (kitchen)
    g.fillStyle = theme.floorLine;
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2) g.fillRect(x * 64, y * 64, 64, 64);
  } else {
    // staggered planks (the original floor)
    g.lineWidth = 3;
    for (let y = 0; y <= 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    [[0, 96], [64, 200], [128, 40], [192, 150]].forEach(([y, x]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); });
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(cols / 2, rows / 2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * One wall, built from boxes so it can have holes: `cuts` = [{ from, to, bottom, top }]
 * (metres along the wall / height). Solid parts go full height; over a cut only the
 * bits below `bottom` and above `top` are built.
 */
function WallRun({ wall, cols, rows, height, cuts, color, emissive, t }) {
  const L = wall === 'back' || wall === 'front' ? cols : rows;
  const ext = wall === 'back' || wall === 'front' ? t : 0; // back/front walls cover the corners
  const pieces = [];
  const sorted = [...cuts].sort((a, b) => a.from - b.from);
  let start = -ext;
  const solid = (a0, a1, y0, y1) => { if (a1 - a0 > 0.001 && y1 - y0 > 0.001) pieces.push([a0, a1, y0, y1]); };
  for (const c of sorted) {
    solid(start, c.from, -0.16, height);
    solid(c.from, c.to, -0.16, c.bottom);
    solid(c.from, c.to, c.top, height);
    start = c.to;
  }
  solid(start, L + ext, -0.16, height);
  return pieces.map(([a0, a1, y0, y1], i) => {
    const mid = (a0 + a1) / 2;
    const len = a1 - a0;
    const pos = {
      back: [mid - cols / 2, (y0 + y1) / 2, -rows / 2 - t / 2],
      front: [mid - cols / 2, (y0 + y1) / 2, rows / 2 + t / 2],
      left: [-cols / 2 - t / 2, (y0 + y1) / 2, mid - rows / 2],
      right: [cols / 2 + t / 2, (y0 + y1) / 2, mid - rows / 2],
    }[wall];
    const size = wall === 'back' || wall === 'front' ? [len, y1 - y0, t] : [t, y1 - y0, len];
    return (
      <mesh key={i} position={pos} receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissive} roughness={1} />
      </mesh>
    );
  });
}

function Trim({ wall, cols, rows, color, height = 0.1, cuts = [] }) {
  const L = wall === 'back' || wall === 'front' ? cols : rows;
  const segs = [];
  let start = 0;
  for (const c of [...cuts].filter((c) => c.bottom === 0).sort((a, b) => a.from - b.from)) { if (c.from > start) segs.push([start, c.from]); start = c.to; }
  if (start < L) segs.push([start, L]);
  return segs.map(([a0, a1], i) => {
    const mid = (a0 + a1) / 2;
    const pos = {
      back: [mid - cols / 2, height / 2, -rows / 2 + 0.015],
      front: [mid - cols / 2, height / 2, rows / 2 - 0.015],
      left: [-cols / 2 + 0.015, height / 2, mid - rows / 2],
      right: [cols / 2 - 0.015, height / 2, mid - rows / 2],
    }[wall];
    const size = wall === 'back' || wall === 'front' ? [a1 - a0, height, 0.03] : [0.03, height, a1 - a0];
    return <mesh key={i} position={pos}><boxGeometry args={size} /><meshStandardMaterial color={color} /></mesh>;
  });
}

export { floorTexture };

export default function RoomShell({ closed = false, theme, doors = [] }) {
  const tex = useMemo(() => floorTexture(theme, ROOM.cols, ROOM.rows), [theme, ROOM.cols, ROOM.rows]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => tex.dispose(), [tex]);
  if (PLACEHOLDERS.roomShell.file) return <Model file={PLACEHOLDERS.roomShell.file} />;
  const { cols, rows, wallHeight: h } = ROOM;
  const t = 0.16; // wall thickness
  const gap = DOOR.width + 0.14;
  // Back and left walls are always whole. Front and right are cut away to a low
  // wall in the room view (Unpacking / Sims style) and whole in the eyes view.
  const walls = ['back', 'left', 'front', 'right'].map((wall) => {
    const full = closed || wall === 'back' || wall === 'left';
    const height = full ? h : DOOR.cutawayHeight;
    const cuts = [];
    for (const d of doors.filter((x) => x.wall === wall)) {
      if (d.open) {
        cuts.push({ from: d.open.from, to: d.open.to, bottom: OPEN_PLAN.barHeight, top: OPEN_PLAN.openingTop });
        cuts.push({ from: d.along - 0.5, to: d.along + 0.5, bottom: 0, top: OPEN_PLAN.openingTop });
      } else if (!full) cuts.push({ from: d.along - gap / 2, to: d.along + gap / 2, bottom: 0, top: height });
    }
    const side = wall === 'left' || wall === 'right';
    return { wall, height, cuts, color: side ? theme.leftWall : theme.backWall, emissive: side ? 0.26 : 0.32 };
  });
  return (
    <group name="placeholder-room">
      {/* floor slab */}
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[cols + t, 0.16, rows + t]} />
        <meshStandardMaterial color={theme.floorColor} roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, 0]} receiveShadow>
        <planeGeometry args={[cols, rows]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      {walls.map((w) => (
        <group key={w.wall} name={`wall-${w.wall}`}>
          <WallRun {...w} cols={cols} rows={rows} t={t} />
          {w.height > 0.5
            ? <Trim wall={w.wall} cols={cols} rows={rows} color={theme.trim} cuts={w.cuts} />
            : <Trim wall={w.wall} cols={cols} rows={rows} color={theme.trim} cuts={w.cuts} height={0.02} />}
        </group>
      ))}
      {/* eyes view: a ceiling */}
      {closed && (
        <mesh position={[0, h + t / 2, 0]}>
          <boxGeometry args={[cols + t * 2, t, rows + t * 2]} />
          <meshStandardMaterial color={EYES.ceilingColor} emissive={EYES.ceilingColor} emissiveIntensity={0.45} roughness={1} />
        </mesh>
      )}
    </group>
  );
}
