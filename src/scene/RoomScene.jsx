import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Html } from '@react-three/drei';
import * as THREE from 'three';
import { useGame } from '../game/store.js';
import { useUI } from '../ui/uiStore.js';
import { furnitureById, clutterById } from '../config/assets.js';
import { ROOM, CLUTTER_DISPLAY_SCALE } from '../config/room.js';
import { conditionFor } from '../game/logic/clutter.js';
import { resolvePlacement, snapPlacement, snapAlong, SNAP } from '../game/logic/placement.js';
import { itemShape } from '../game/logic/shapes.js';
import { placementTransform, cellToWorld } from './transforms.js';
import OpenPlan from './OpenPlan.jsx';
import { Model, useModel } from './Model.jsx';
import RoomShell from './RoomShell.jsx';
import Doors from './Doors.jsx';
import { roomById } from '../config/rooms.js';
import { doorwaysFor, doorsFor, roomObstacles } from '../game/logic/rooms.js';
import Character, { Pet, WalkMarker, EyesCamera } from './Character.jsx';
import { actor, walkTo } from './actorState.js';
import { blockedSet, findPath } from '../game/logic/movement.js';
import ItemFx from './ItemFx.jsx';
import Ambience from './Ambience.jsx';
import { interact, nearestUsable, useProps, isOn } from './interact.js';
import { interactionFor, actionLabel } from '../config/interactions.js';
import { rotateItem, startMove, dropDragged, hushClicks, clicksHushed } from '../ui/furnitureActions.js';

const CLICK_SLOP = 6; // px of drag before a click counts as a camera move
const setCursor = (c) => { document.body.style.cursor = c; };

export default function RoomScene() {
  const placing = useUI((s) => !!s.placement);
  const eyes = useUI((s) => s.view === 'eyes');
  const currentRoom = useGame((s) => s.currentRoom);
  // paused: the room stops (and stops using the graphics card) until you resume
  const paused = useUI((s) => s.menu === 'settings');
  return (
    <Canvas
      frameloop={paused ? 'never' : 'always'}
      shadows
      flat
      dpr={[1, 2]}
      camera={{ position: [8.2, 7.4, 8.2], fov: 30, near: 0.1, far: 80 }}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      onPointerMissed={(e) => { if (e.type === 'click' && !placing && !clicksHushed()) useUI.getState().select(null); }}
    >
      <color attach="background" args={[ROOM.colors.background]} />
      <fog attach="fog" args={[ROOM.colors.background, 22, 40]} />
      <Lights />
      <ResponsiveCamera eyes={eyes} />
      <Suspense fallback={null}>
        <RoomShell closed={eyes} theme={roomById[currentRoom].theme} doors={doorsFor(currentRoom)} />
        <Doors />
        <OpenPlan />
        <PlacedItems />
        <ClutterLayer />
        <Character />
        <Pet />
        <WalkFloor />
        <WalkMarker />
        <PlacementLayer />
        <UseHint />
        <Ambience eyes={eyes} />
      </Suspense>
      <ContactShadows key={currentRoom} position={[0, 0.004, 0]} scale={Math.max(ROOM.cols, ROOM.rows) + 1} blur={2.4} opacity={0.25} far={2} />
      {eyes ? <EyesCamera /> : (
      <OrbitControls
          makeDefault
          target={[0, 0.6, 0]}
          enablePan={false}
          enableDamping
          minDistance={7}
          maxDistance={19}
          minPolarAngle={0.55}
          maxPolarAngle={1.2}
          minAzimuthAngle={0.12}
          maxAzimuthAngle={Math.PI / 2 - 0.12}
        />
      )}
    </Canvas>
  );
}

/** Pull the camera back on tall/narrow screens so the whole room fits. */
function ResponsiveCamera({ eyes }) {
  const { camera, size } = useThree();
  useEffect(() => {
    if (eyes) return; // the eyes camera sets its own field of view
    const aspect = size.width / size.height;
    camera.fov = aspect < 0.75 ? 58 : aspect < 1.1 ? 40 : 30;
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, eyes]);
  return null;
}

function Lights() {
  return (
    <>
      <hemisphereLight args={['#fff6ea', '#d9c8a8', 1.1]} />
      <directionalLight
        position={[5, 9, 6]}
        intensity={1.6}
        color="#fff1dd"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <directionalLight position={[-6, 4, -2]} intensity={0.35} color="#dfe8ee" />
    </>
  );
}

function useCondition() {
  const count = useGame((s) => s.clutter.length);
  return conditionFor(count);
}

/* ── Furniture ───────────────────────────────────────── */
function PlacedItems() {
  const placed = useGame((s) => s.placed);
  const moving = useUI((s) => (s.placement?.mode === 'move' ? s.placement.uid : null));
  const selected = useUI((s) => s.selectedUid);
  const condition = useCondition();
  const toggled = useProps((s) => s.toggled);
  const hidden = new Set(moving ? [moving, ...placed.filter((p) => p.surfaceOf === moving).map((p) => p.uid)] : []);
  // real lights are costly: only the first few lamps that are switched on cast light
  const lit = new Set(placed.filter((p) => furnitureById[p.itemId]?.light && !hidden.has(p.uid) && isOn(p.uid, p.itemId, toggled)).slice(0, 6).map((p) => p.uid));
  return (
    <group>
      {placed.map((p) => (hidden.has(p.uid) ? null : (
        <PlacedItem key={p.uid} p={p} placed={placed} selected={selected === p.uid} condition={condition.id} castLight={lit.has(p.uid)} />
      )))}
    </group>
  );
}

function PlacedItem({ p, placed, selected, condition, castLight }) {
  const item = furnitureById[p.itemId];
  const [root, setRoot] = useState(null);
  const controls = useThree((s) => s.controls);
  const t = placementTransform(p, placed);
  if (!t) return null;
  const usable = !!interactionFor(p.itemId);
  const wilting = item.variants?.wilting && (condition === 'messy' || condition === 'very_messy');
  const file = wilting ? item.variants.wilting : item.file;
  const onClick = (e) => {
    if (useUI.getState().placement || e.delta > CLICK_SLOP || clicksHushed()) return;
    if (useUI.getState().view === 'eyes') {
      // eyes view: clicking something uses it
      if (usable) { e.stopPropagation(); interact(p.uid); }
      return;
    }
    e.stopPropagation();
    // like the Sims: click to select, click again to turn it
    if (useUI.getState().selectedUid === p.uid) rotateItem(p.uid);
    else useUI.getState().select(p.uid);
  };
  // right-click turns it too
  const onContextMenu = (e) => {
    if (useUI.getState().placement || useUI.getState().view === 'eyes') return;
    e.stopPropagation();
    e.nativeEvent.preventDefault();
    useUI.getState().select(p.uid);
    rotateItem(p.uid);
  };
  // drag to move: press on it and pull (on touch screens, select it first)
  const onPointerDown = (e) => {
    const ui = useUI.getState();
    if (ui.placement || ui.view === 'eyes' || e.button !== 0) return;
    if (e.pointerType !== 'mouse' && ui.selectedUid !== p.uid) return;
    e.stopPropagation();
    const start = [e.clientX, e.clientY];
    if (controls) controls.enabled = false; // don't spin the camera while holding furniture
    let dragging = false;
    const move = (ev) => {
      if (dragging || Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) < 7) return;
      dragging = true;
      startMove(p.uid, { drag: true });
      setCursor('grabbing');
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (controls) controls.enabled = true;
      if (dragging) { hushClicks(); dropDragged(); setCursor('auto'); }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  return (
    <group position={t.position} rotation-y={t.rotY}>
      <group
        onClick={onClick}
        onPointerDown={onPointerDown}
        onContextMenu={onContextMenu}
        onPointerOver={(e) => { if (!useUI.getState().placement && (useUI.getState().view !== 'eyes' || usable)) { e.stopPropagation(); setCursor('pointer'); } }}
        onPointerOut={() => setCursor(useUI.getState().view === 'eyes' ? '' : 'auto')}
      >
        <group ref={setRoot}>
          <Model file={file} itemId={p.itemId} />
        </group>
      </group>
      <ItemFx p={p} root={root} castLight={castLight} />
      {selected && <FootprintTile item={item} layer={p.layer} color="#C6BCCB" />}
    </group>
  );
}

/** The item's real footprint, drawn on the floor (or on the wall) under the model. */
function FootprintTile({ item, layer, color, opacity = 0.55 }) {
  const sh = itemShape(item.id);
  if (layer === 'wall') {
    return (
      <mesh position={[0, 0, 0.03]} raycast={() => null}>
        <planeGeometry args={[sh.w + 0.08, Math.max(0.3, sh.h) + 0.08]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * 0.6} depthWrite={false} />
      </mesh>
    );
  }
  return (
    <mesh rotation-x={-Math.PI / 2} position={[sh.ox, layer === 'surface' ? 0.005 : 0.012, sh.oz]} raycast={() => null} renderOrder={2}>
      <planeGeometry args={[sh.w + 0.04, sh.d + 0.04]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

/* ── Clutter ─────────────────────────────────────────── */
function ClutterLayer() {
  const clutter = useGame((s) => s.clutter);
  const selected = useUI((s) => s.selectedClutter);
  return (
    <group>
      {clutter.filter((c) => c.spot && clutterById[c.assetId]).map((c) => (
        <Suspense key={c.id} fallback={null}><ClutterPiece c={c} selected={selected.includes(c.id)} /></Suspense> /* new mess loads on its own, without blanking the room */
      ))}
    </group>
  );
}

function ClutterPiece({ c, selected }) {
  const ref = useRef();
  const born = useRef(performance.now());
  const [x, z] = cellToWorld([c.spot.x, c.spot.z]);
  useFrame(() => {
    if (!ref.current) return;
    const k = Math.min(1, (performance.now() - born.current) / 450);
    const s = k < 1 ? 0.6 + 0.4 * (1 - Math.pow(1 - k, 3)) * (1 + 0.15 * Math.sin(k * Math.PI)) : 1;
    ref.current.scale.setScalar(s * CLUTTER_DISPLAY_SCALE);
  });
  return (
    <group position={[x, 0.004, z]}>
      <group
        ref={ref}
        rotation-y={c.spot.rotY}
        onClick={(e) => {
          if (useUI.getState().placement || useUI.getState().view === 'eyes' || e.delta > CLICK_SLOP) return;
          e.stopPropagation();
          if (c.stuff) useUI.getState().openSort(c.id); // a thing to decide about, not rubbish
          else useUI.getState().toggleClutter(c.id);
        }}
        onPointerOver={(e) => { e.stopPropagation(); setCursor('pointer'); }}
        onPointerOut={() => setCursor('auto')}
      >
        <Model file={clutterById[c.assetId].file} />
      </group>
      {c.stuff && <SortTag parcel={c.stuff.kind === 'parcel'} seed={c.spot.x * 7 + c.spot.z} />}
      {selected && (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]} raycast={() => null}>
          <ringGeometry args={[0.3, 0.38, 40]} />
          <meshBasicMaterial color="#D6B4B0" transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}

/** A little floating tag over things you can sort: "?" for move-in stuff, a box for new parcels. */
const tagTextures = {};
function tagTexture(parcel) {
  const key = parcel ? 'parcel' : 'stuff';
  if (tagTextures[key]) return tagTextures[key];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(60,40,30,0.18)';
  x.beginPath(); x.arc(64, 68, 50, 0, Math.PI * 2); x.fill();
  x.fillStyle = parcel ? '#F3DDD9' : '#FFFDF8';
  x.beginPath(); x.arc(64, 62, 50, 0, Math.PI * 2); x.fill();
  x.lineWidth = 6; x.strokeStyle = '#D6B4B0'; x.stroke();
  x.fillStyle = '#5B4339';
  x.font = parcel ? '56px sans-serif' : 'bold 64px sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(parcel ? '📦' : '?', 64, parcel ? 66 : 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (tagTextures[key] = t);
}
function SortTag({ parcel, seed }) {
  const ref = useRef();
  const map = useMemo(() => tagTexture(parcel), [parcel]);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = 0.62 + Math.sin(clock.elapsedTime * 2.2 + seed) * 0.04;
  });
  return (
    <sprite ref={ref} scale={[0.28, 0.28, 0.28]} position={[0, 0.62, 0]} raycast={() => null}>
      <spriteMaterial map={map} transparent depthWrite={false} />
    </sprite>
  );
}

/* ── Character & pet (see Character.jsx) + tap-to-walk floor ── */
function WalkFloor() {
  const placing = useUI((s) => !!s.placement);
  const placed = useGame((s) => s.placed);
  const currentRoom = useGame((s) => s.currentRoom);
  const blocked = useMemo(() => blockedSet(placed, ROOM, roomObstacles(currentRoom)), [placed, currentRoom]);
  if (placing) return null;
  const onClick = (e) => {
    if (e.delta > CLICK_SLOP || clicksHushed()) return;
    e.stopPropagation();
    useUI.getState().select(null);
    const to = [e.point.x, e.point.z];
    walkTo(findPath(actor.pos, to, blocked), to);
  };
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.003, 0]} onClick={onClick}>
      <planeGeometry args={[ROOM.cols, ROOM.rows]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/* ── Placement (ghost + hit surfaces) ────────────────── */
function PlacementLayer() {
  const placement = useUI((s) => s.placement);
  const placed = useGame((s) => s.placed);
  const currentRoom = useGame((s) => s.currentRoom);
  const last = useRef(null);
  if (!placement) return null;
  const item = furnitureById[placement.itemId];
  const isWall = item.kind === 'wall';
  const doorways = doorwaysFor(currentRoom);

  const result = resolvePlacement(placed, placement.itemId, {
    pos: placement.pos, deg: placement.deg, wall: placement.wall, along: placement.along, ignoreUid: placement.uid, doorways,
  });

  const updateFromPoint = (point, wall) => {
    const p = useUI.getState().placement;
    if (!p) return;
    if (isWall) {
      const along = snapAlong(wall === 'back' ? point.x + ROOM.cols / 2 : point.z + ROOM.rows / 2);
      if (p.wall !== wall || p.along !== along) useUI.getState().updatePlacement({ wall, along });
      return;
    }
    // pointer (on the floor, or on a table top for decor) → tidy position
    const raw = [point.x + ROOM.cols / 2, point.z + ROOM.rows / 2];
    const snap = snapPlacement(useGame.getState().placed, p.itemId, { pos: raw, deg: p.userDeg ?? p.deg ?? 0, ignoreUid: p.uid, doorways });
    if (!p.pos || snap.pos[0] !== p.pos[0] || snap.pos[1] !== p.pos[1] || snap.deg !== p.deg) useUI.getState().updatePlacement(snap);
  };

  const onFloorMove = (e) => { if (!isWall) updateFromPoint(e.intersections[0]?.point || e.point, null); };
  const onWallMove = (wall) => (e) => { if (isWall) { e.stopPropagation(); updateFromPoint(e.point, wall); } };
  const where = () => { const p = useUI.getState().placement; return JSON.stringify([p.pos, p.deg, p.wall, p.along]); };
  const onDown = () => { last.current = where(); };
  const onClick = (e) => {
    if (e.delta > CLICK_SLOP || clicksHushed()) return;
    // first tap moves the ghost (touch); a click on the same spot places it
    if (last.current === where()) window.dispatchEvent(new CustomEvent('mimo:confirm-placement'));
  };

  const t = result.placement ? placementTransform({ ...result.placement, uid: '__ghost' }, placed) : null;
  const color = result.valid ? '#B6C1A8' : '#D6B4B0';
  return (
    <group>
      {/* hit planes */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]} onPointerMove={onFloorMove} onPointerDown={(e) => { onFloorMove(e); onDown(); }} onClick={onClick}>
        <planeGeometry args={[ROOM.cols + 4, ROOM.rows + 4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {isWall && (
        <>
          <mesh position={[0, ROOM.wallHeight / 2, -ROOM.rows / 2 + 0.01]} onPointerMove={onWallMove('back')} onPointerDown={(e) => { onWallMove('back')(e); onDown(); }} onClick={onClick}>
            <planeGeometry args={[ROOM.cols, ROOM.wallHeight]} />
            <meshBasicMaterial color="#B4C2CB" transparent opacity={0.12} depthWrite={false} />
          </mesh>
          <mesh position={[-ROOM.cols / 2 + 0.01, ROOM.wallHeight / 2, 0]} rotation-y={Math.PI / 2} onPointerMove={onWallMove('left')} onPointerDown={(e) => { onWallMove('left')(e); onDown(); }} onClick={onClick}>
            <planeGeometry args={[ROOM.rows, ROOM.wallHeight]} />
            <meshBasicMaterial color="#B4C2CB" transparent opacity={0.12} depthWrite={false} />
          </mesh>
        </>
      )}
      <GridOverlay key={`${ROOM.cols}x${ROOM.rows}`} />
      {t && (
        <group position={t.position} rotation-y={t.rotY}>
          <Model file={item.file} ghost />
          <FootprintTile item={item} layer={result.placement.layer} color={color} opacity={0.7} />
        </group>
      )}
    </group>
  );
}

/** The placement grid: faint lines every 25 cm (the snap), stronger every metre. */
function GridOverlay() {
  const [fine, metre] = useMemo(() => {
    const { cols, rows } = ROOM;
    const lines = (step) => {
      const pts = [];
      for (let x = 0; x <= cols + 1e-6; x += step) pts.push(x - cols / 2, 0, -rows / 2, x - cols / 2, 0, rows / 2);
      for (let z = 0; z <= rows + 1e-6; z += step) pts.push(-cols / 2, 0, z - rows / 2, cols / 2, 0, z - rows / 2);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      return g;
    };
    return [lines(SNAP), lines(1)];
  }, []);
  return (
    <group position={[0, 0.008, 0]}>
      <lineSegments geometry={fine} raycast={() => null}><lineBasicMaterial color="#75695C" transparent opacity={0.09} /></lineSegments>
      <lineSegments geometry={metre} raycast={() => null}><lineBasicMaterial color="#75695C" transparent opacity={0.22} /></lineSegments>
    </group>
  );
}

/* ── "E · Jump on the bed": what you can use from where you stand ── */
function UseHint() {
  const placed = useGame((s) => s.placed);
  const blocked = useUI((s) => !!(s.placement || s.menu || s.panel || s.levelUps.length));
  const toggled = useProps((s) => s.toggled);
  const [near, setNear] = useState(null);
  const tick = useRef(0);
  useFrame((_, dt) => {
    tick.current += dt;
    if (tick.current < 0.2) return;
    tick.current = 0;
    const sitting = actor.script && actor.script.stage === 'sitting' ? actor.script.uid : null;
    const busy = actor.script && !sitting;
    const p = busy || actor.path ? null : sitting ? placed.find((x) => x.uid === sitting) : nearestUsable(placed);
    const key = p ? `${p.uid}|${sitting ? 'up' : ''}` : null;
    if (key !== near?.key) setNear(p ? { key, uid: p.uid, standUp: !!sitting } : null);
  });
  if (!near || blocked) return null;
  const p = placed.find((x) => x.uid === near.uid);
  if (!p) return null;
  const def = interactionFor(p.itemId);
  const t = placementTransform(p, placed);
  const h = itemShape(p.itemId).h;
  const label = near.standUp ? 'Stand up' : actionLabel(def, isOn(p.uid, p.itemId, toggled));
  const y = p.layer === 'wall' ? t.position[1] + 0.25 : t.position[1] + Math.min(h, 1.9) + 0.28;
  return (
    <Html position={[t.position[0], y, t.position[2]]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'auto' }}>
      <button className="use-hint" onClick={() => interact(p.uid)}>
        <kbd>E</kbd> {label}
      </button>
    </Html>
  );
}
