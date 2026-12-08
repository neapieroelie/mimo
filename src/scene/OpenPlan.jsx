// The open kitchen: where two rooms connect over a breakfast bar instead of a door.
// ⚠️ PLACEHOLDER — built in code (bar, veil) until the team designs it (checklist E1).
//
// From either room you see the bar, and above it a soft veil with a blurry
// glimpse of the other room (its floor and furniture, faded): enough to know the
// kitchen is there, not enough to see what's going on. Walk through the gap at
// the end of the bar to go in (it works like a door).
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useGame, roomLayoutFor } from '../game/store.js';
import { useUI } from '../ui/uiStore.js';
import { ROOM } from '../config/room.js';
import { OPEN_PLAN, roomById } from '../config/rooms.js';
import { furnitureById } from '../config/assets.js';
import { levelForPoints } from '../game/logic/progression.js';
import { doorsFor, geomFor, houseRect, isRoomUnlocked } from '../game/logic/rooms.js';
import { placementTransform } from './transforms.js';
import { floorTexture } from './RoomShell.jsx';
import { Model } from './Model.jsx';

const BAR_TOP = '#F3EEE4';

/** Position along a wall (metres from its start) at height y, nudged `out` metres outward → world. */
function onWall(wall, along, y, out = 0) {
  const { cols, rows } = ROOM;
  if (wall === 'back') return [along - cols / 2, y, -rows / 2 - out];
  if (wall === 'front') return [along - cols / 2, y, rows / 2 + out];
  if (wall === 'left') return [-cols / 2 - out, y, along - rows / 2];
  return [cols / 2 + out, y, along - rows / 2];
}
const spanSize = (wall, len, h, d) => (wall === 'back' || wall === 'front' ? [len, h, d] : [d, h, len]);

function Bar({ door, color }) {
  const { from, to } = door.open;
  const len = to - from;
  const mid = (from + to) / 2;
  const { barHeight: h, barDepth: d } = OPEN_PLAN;
  return (
    <group name="breakfast-bar">
      <mesh position={onWall(door.wall, mid, (h - 0.04) / 2)} castShadow receiveShadow>
        <boxGeometry args={spanSize(door.wall, len, h - 0.04, d - 0.08)} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={onWall(door.wall, mid, h - 0.02)} castShadow receiveShadow>
        <boxGeometry args={spanSize(door.wall, len + 0.04, 0.04, d)} />
        <meshStandardMaterial color={BAR_TOP} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** The other room, faded: its floor and furniture where they really are in the house. */
function Glimpse({ roomId, unlocked }) {
  const here = useGame((s) => s.currentRoom);
  const placed = useGame((s) => (unlocked ? s.roomData[roomId]?.placed : null)) || (unlocked ? roomLayoutFor(roomId) : []);
  const g = geomFor(roomId);
  const theme = roomById[roomId].theme;
  const tex = useMemo(() => floorTexture(theme, g.cols, g.rows), [theme, g.cols, g.rows]);
  useEffect(() => () => tex.dispose(), [tex]);
  // where that room's centre is, seen from this room's centre
  const A = houseRect(here);
  const B = houseRect(roomId);
  const off = [(B.x0 + B.x1) / 2 - (A.x0 + A.x1) / 2, (B.z0 + B.z1) / 2 - (A.z0 + A.z1) / 2];
  return (
    <group position={[off[0], 0, off[1]]} name={`glimpse-${roomId}`}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, 0]} raycast={() => null}>
        <planeGeometry args={[g.cols, g.rows]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      {placed.filter((p) => p.layer !== 'wall' && furnitureById[p.itemId]).map((p) => {
        const t = placementTransform(p, placed, g);
        return t && (
          <group key={p.uid} position={t.position} rotation-y={t.rotY} raycast={() => null}>
            <Model file={furnitureById[p.itemId].file} />
          </group>
        );
      })}
    </group>
  );
}

function Veil({ door, locked }) {
  const { from, to } = door.open;
  const a0 = Math.min(from, door.along - 0.5);
  const a1 = Math.max(to, door.along + 0.5);
  const top = OPEN_PLAN.openingTop;
  const side = door.wall === 'left' || door.wall === 'right';
  return (
    <mesh position={onWall(door.wall, (a0 + a1) / 2, top / 2, 0.02)} rotation-y={side ? Math.PI / 2 : 0} raycast={() => null} renderOrder={3}>
      <planeGeometry args={[a1 - a0, top]} />
      <meshBasicMaterial color={OPEN_PLAN.veilColor} transparent opacity={locked ? 0.95 : OPEN_PLAN.veilOpacity} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

export default function OpenPlan() {
  const currentRoom = useGame((s) => s.currentRoom);
  const level = useGame((s) => levelForPoints(s.lifetimePoints));
  const eyes = useUI((s) => s.view === 'eyes');
  const opens = doorsFor(currentRoom).filter((d) => d.open);
  return opens.map((d) => {
    const fullWall = eyes || d.wall === 'back' || d.wall === 'left';
    const unlocked = isRoomUnlocked(d.to, level);
    const barColor = roomById[[currentRoom, d.to].includes('kitchen') ? 'kitchen' : d.to].theme.trim;
    return (
      <group key={d.to}>
        <Bar door={d} color={barColor} />
        {fullWall && <Glimpse roomId={d.to} unlocked={unlocked} />}
        {fullWall && <Veil door={d} locked={!unlocked} />}
      </group>
    );
  });
}
