// ⚠️ PLACEHOLDER DOORS — built in code (no door model yet, checklist E11).
// One door per neighbouring room (see HOUSE in src/config/rooms.js), painted in
// that room's colour, with a name sign. Locked doors are dimmed and their sign
// shows the level that opens them. On the cut-away front / right walls a door is
// an open doorway with the sign facing you; in the eyes view every wall is whole.
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useGame } from '../game/store.js';
import { useUI } from '../ui/uiStore.js';
import { DOOR, OPEN_PLAN, roomById } from '../config/rooms.js';
import { levelForPoints } from '../game/logic/progression.js';
import { doorsFor, isRoomUnlocked } from '../game/logic/rooms.js';
import { walkToDoor } from './travel.js';

const CLICK_SLOP = 6;
const COCOA = '#51483F';

function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    Promise.all([document.fonts?.load('600 60px Fredoka'), document.fonts?.ready]).finally(() => alive && setReady(true));
    return () => { alive = false; };
  }, []);
  return ready;
}

function signTexture(name, color, lockedLevel, fontsReady) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  const r = 36;
  g.fillStyle = '#FFFDF8';
  g.beginPath(); g.roundRect(4, 4, 504, 152, r); g.fill();
  g.lineWidth = 8; g.strokeStyle = color; g.stroke();
  g.fillStyle = COCOA;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const font = fontsReady ? 'Fredoka, Figtree, sans-serif' : 'sans-serif';
  if (lockedLevel) {
    // padlock glyph + "Level N"
    g.font = `600 54px ${font}`;
    g.fillText(name, 256, 58);
    g.font = `500 38px ${font}`;
    const label = `Level ${lockedLevel}`;
    const w = g.measureText(label).width;
    const lx = 256 - w / 2 - 22;
    g.fillText(label, 256 + 14, 116);
    g.lineWidth = 6; g.strokeStyle = COCOA;
    g.beginPath(); g.arc(lx, 108, 10, Math.PI, 0); g.stroke();
    g.fillRect(lx - 15, 106, 30, 22);
  } else {
    g.font = `600 64px ${font}`;
    g.fillText(name, 256, 84);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function Door({ door, unlocked, fontsReady, cutaway }) {
  const target = roomById[door.to];
  const { width: w, height: h } = DOOR;
  const color = target.theme.accent;
  const sign = useMemo(() => signTexture(target.name, color, unlocked ? null : target.level, fontsReady), [target, color, unlocked, fontsReady]);
  useEffect(() => () => sign.dispose(), [sign]);
  const panel = useMemo(() => new THREE.Color(color).lerp(new THREE.Color('#9b948c'), unlocked ? 0 : 0.45), [color, unlocked]);
  const trim = roomById[useGame.getState().currentRoom].theme.trim;

  const onClick = (e) => {
    if (e.delta > CLICK_SLOP || useUI.getState().placement) return;
    e.stopPropagation();
    walkToDoor(door);
  };
  const over = (e) => { if (!useUI.getState().placement) { e.stopPropagation(); document.body.style.cursor = 'pointer'; } };
  const out = () => { document.body.style.cursor = ''; };

  // local space: door on the wall plane, +Z into the room, bottom at y = 0
  const frame = 0.07;
  if (door.open && !cutaway) {
    // open-plan gap at the end of a breakfast bar: a sign over it, and the gap to click
    return (
      <group position={[door.x, 0, door.z]} rotation-y={door.facing} name={`opening-to-${door.to}`}>
        <group onClick={onClick} onPointerOver={over} onPointerOut={out}>
          <mesh position={[0, OPEN_PLAN.openingTop + 0.2, 0.02]}>
            <planeGeometry args={[0.78, 0.244]} />
            <meshBasicMaterial map={sign} transparent toneMapped={false} />
          </mesh>
          <mesh position={[0, 1, 0.1]}>
            <boxGeometry args={[0.9, 2, 0.3]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
        {unlocked && (
          <mesh position={[0, 0.006, 0.36]} rotation-x={-Math.PI / 2} raycast={() => null} receiveShadow>
            <planeGeometry args={[w * 0.9, 0.42]} />
            <meshStandardMaterial color={color} roughness={1} transparent opacity={0.55} />
          </mesh>
        )}
      </group>
    );
  }
  if (cutaway) {
    const ch = DOOR.cutawayHeight;
    return (
      <group position={[door.x, 0, door.z]} rotation-y={door.facing} name={`doorway-to-${door.to}`}>
        <group onClick={onClick} onPointerOver={over} onPointerOut={out}>
          {/* posts either side of the gap in the low wall */}
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * (w / 2 + frame / 2 + 0.02), (ch + 0.06) / 2, -0.08]}>
              <boxGeometry args={[frame, ch + 0.06, 0.18]} />
              <meshStandardMaterial color={trim} />
            </mesh>
          ))}
          {/* threshold strip in the next room's colour */}
          <mesh position={[0, 0.004, -0.08]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[w + 0.1, 0.18]} />
            <meshStandardMaterial color={panel} roughness={0.9} />
          </mesh>
          {/* sign on a little post, facing out toward the camera */}
          <mesh position={[0, 0.3, -0.12]}><boxGeometry args={[0.04, 0.6, 0.04]} /><meshStandardMaterial color={trim} /></mesh>
          <mesh position={[0, 0.66, -0.15]} rotation-y={Math.PI}>
            <planeGeometry args={[0.78, 0.244]} />
            <meshBasicMaterial map={sign} transparent toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          {/* invisible hit area over the gap */}
          <mesh position={[0, 0.5, -0.05]}>
            <boxGeometry args={[w, 1, 0.4]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
        {unlocked && (
          <mesh position={[0, 0.006, 0.36]} rotation-x={-Math.PI / 2} raycast={() => null} receiveShadow>
            <planeGeometry args={[w * 0.9, 0.42]} />
            <meshStandardMaterial color={color} roughness={1} transparent opacity={0.55} />
          </mesh>
        )}
      </group>
    );
  }
  return (
    <group position={[door.x, 0, door.z]} rotation-y={door.facing} name={`door-to-${door.to}`}>
      <group onClick={onClick} onPointerOver={over} onPointerOut={out}>
        {/* panel */}
        <mesh position={[0, h / 2, 0.03]} castShadow={false} receiveShadow>
          <boxGeometry args={[w, h, 0.05]} />
          <meshStandardMaterial color={panel} roughness={0.8} emissive={panel} emissiveIntensity={0.18} />
        </mesh>
        {/* two soft inset panels */}
        {[0.47, 0.18].map((y, i) => (
          <mesh key={i} position={[0, h * y + (i ? 0 : 0.05), 0.058]}>
            <boxGeometry args={[w * 0.66, h * (i ? 0.24 : 0.36), 0.01]} />
            <meshStandardMaterial color={panel.clone().offsetHSL(0, 0, 0.06)} roughness={0.8} emissive={panel} emissiveIntensity={0.12} />
          </mesh>
        ))}
        {/* knob */}
        <mesh position={[w * 0.36, h * 0.48, 0.085]}>
          <sphereGeometry args={[0.035, 16, 12]} />
          <meshStandardMaterial color={unlocked ? '#E4D3A5' : '#a39d95'} metalness={0.3} roughness={0.35} />
        </mesh>
        {/* frame */}
        <mesh position={[-(w / 2 + frame / 2), h / 2, 0.035]}><boxGeometry args={[frame, h + frame, 0.07]} /><meshStandardMaterial color={trim} /></mesh>
        <mesh position={[w / 2 + frame / 2, h / 2, 0.035]}><boxGeometry args={[frame, h + frame, 0.07]} /><meshStandardMaterial color={trim} /></mesh>
        <mesh position={[0, h + frame / 2, 0.035]}><boxGeometry args={[w + frame * 2, frame, 0.07]} /><meshStandardMaterial color={trim} /></mesh>
        {/* sign */}
        <mesh position={[0, h + 0.3, 0.03]}>
          <planeGeometry args={[0.78, 0.244]} />
          <meshBasicMaterial map={sign} transparent toneMapped={false} />
        </mesh>
      </group>
      {/* doormat in the doorway (only for doors you can use) */}
      {unlocked && (
        <mesh position={[0, 0.006, 0.36]} rotation-x={-Math.PI / 2} raycast={() => null} receiveShadow>
          <planeGeometry args={[w * 0.9, 0.42]} />
          <meshStandardMaterial color={color} roughness={1} transparent opacity={0.55} />
        </mesh>
      )}
    </group>
  );
}

export default function Doors() {
  const currentRoom = useGame((s) => s.currentRoom);
  const eyes = useUI((s) => s.view === 'eyes');
  const level = useGame((s) => levelForPoints(s.lifetimePoints));
  const fontsReady = useFontsReady();
  const doors = useMemo(() => doorsFor(currentRoom), [currentRoom]);
  return (
    <group name="doors">
      {doors.map((d) => <Door key={`${currentRoom}-${d.to}-${eyes}`} door={d} unlocked={isRoomUnlocked(d.to, level)} fontsReady={fontsReady} cutaway={!eyes && (d.wall === 'front' || d.wall === 'right')} />)}
    </group>
  );
}
