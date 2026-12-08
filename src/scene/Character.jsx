// Player character: code rig (see autoRig.js) + procedural idle / walk / jump,
// keyboard + tap-to-walk movement with collision, and the capybara following.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { EYES } from '../config/room.js';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useGame } from '../game/store.js';
import { useUI } from '../ui/uiStore.js';
import { CHARACTER, CLOTHING, PET } from '../config/assets.js';
import { conditionFor } from '../game/logic/clutter.js';
import { ROOM } from '../config/room.js';
import { roomObstacles } from '../game/logic/rooms.js';
import { MOVE, blockedSet, moveWithCollision, isFree, nearestFreePoint, stepJump } from '../game/logic/movement.js';
import { resolveAsset } from '../config/assetUrl.js';
import { rigCharacter } from './autoRig.js';
import { applyLook } from './look.js';
import { FACES } from '../config/look.js';
import { useModel } from './Model.jsx';
import { actor } from './actorState.js';
import { sfx } from '../audio/engine.js';
import { doorAt } from '../game/logic/rooms.js';
import { stepIntoDoor, clearLockedNotice } from './travel.js';
import { interact, nearestUsable, stopScript, petCapybara } from './interact.js';
import { Burst } from './ItemFx.jsx';
import { choreOpen } from '../game/choreEvents.js';
import { capySad } from '../game/logic/chores.js';
import { interactionFor } from '../config/interactions.js';

const CLICK_SLOP = 6;
const STRIDE = 0.34; // metres per full gait cycle
const MOVE_KEYS = { w: 'f', arrowup: 'f', s: 'b', arrowdown: 'b', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r' };

function setMorph(root, meshName, key, value) {
  root.traverse((o) => {
    if (o.morphTargetDictionary && o.name.startsWith(meshName)) {
      const i = o.morphTargetDictionary[key];
      if (i !== undefined) o.morphTargetInfluences[i] = value;
    }
  });
}
const ease = (k) => k * k * (3 - 2 * k);
const HOP = 0.42; // s to hop onto / off a bed or seat
const BOUNCE = 0.56; // s per bounce
const lerpAngle = (a, b, t) => a + ((((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) * t;
const typing = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
const eyesOn = () => useUI.getState().view === 'eyes';
const inputBlocked = () => { const u = useUI.getState(); return !!(u.menu || u.panel || u.placement || u.levelUps.length); };

/* ── Keyboard ───────────────────────────────────────── */
function useKeyboard() {
  useEffect(() => {
    const down = (e) => {
      if (typing(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === 'escape' && eyesOn()) { useUI.getState().exitEyes(); return; }
      if (inputBlocked()) return;
      if (k === 'v' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
        actor.keys.clear();
        if (eyesOn()) useUI.getState().exitEyes(); else useUI.getState().enterEyes();
        return;
      }
      // eyes view: left / right arrows turn your head instead of side-stepping
      if (eyesOn() && (k === 'arrowleft' || k === 'arrowright')) { actor.keys.add(k === 'arrowleft' ? 'tl' : 'tr'); e.preventDefault(); return; }
      if (MOVE_KEYS[k]) { actor.keys.add(MOVE_KEYS[k]); actor.path = null; actor.target = null; actor.onArrive = null; e.preventDefault(); }
      // E: use the nearest thing (or stand up)
      if (k === 'e' && !e.repeat && !e.metaKey && !e.ctrlKey) {
        if (actor.script && actor.script.stage === 'sitting') { stopScript(); return; }
        // a selected piece you can use comes first, then whatever is nearest
        const sel = useUI.getState().selectedUid;
        const selP = sel && useGame.getState().placed.find((x) => x.uid === sel);
        if (selP && interactionFor(selP.itemId)) { interact(sel); return; }
        const near = nearestUsable();
        if (near) interact(near.uid);
        return;
      }
      // Space jumps unless a button has *keyboard* focus (then Space presses it, as expected).
      const mouseFocusedButton = e.target.tagName === 'BUTTON' && !e.target.matches(':focus-visible');
      if (k === ' ' && (e.target === document.body || e.target.tagName === 'CANVAS' || mouseFocusedButton)) {
        actor.jumpQueued = true; e.preventDefault();
        if (mouseFocusedButton) e.target.blur();
      }
    };
    const up = (e) => {
      const key = e.key.toLowerCase();
      const k = MOVE_KEYS[key];
      if (k) actor.keys.delete(k);
      if (key === 'arrowleft') actor.keys.delete('tl');
      if (key === 'arrowright') actor.keys.delete('tr');
    };
    const clear = () => actor.keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', clear); };
  }, []);
}

/**
 * Sitting and bed-bouncing (set up by interact.js). Moves the character along a
 * hop / bounce, and hands back the script while one is running.
 */
function runScript(dt, a, hipH, placed) {
  const s = actor.script;
  if (!s) return null;
  const sitY = s.top - hipH * 0.78;
  const top = s.kind === 'sit' ? sitY : s.top;
  const gone = !placed.some((p) => p.uid === s.uid);
  const wantsOut = actor.keys.size || actor.path || actor.stick[0] || actor.stick[1] || actor.jumpQueued || actor.travelling;
  if (gone) { actor.script = null; actor.y = 0; actor.bounce.squash = 0; return null; }
  if (wantsOut && (s.stage === 'sitting' || s.stage === 'bounce')) { s.stage = 'off'; s.t = 0; }
  actor.jumpQueued = false;
  actor.grounded = false;
  s.t += dt;
  s.inAir = false;
  actor.bounce.squash = Math.max(0, actor.bounce.squash - dt * 6);
  const toward = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
  if (s.stage === 'on') {
    const k = Math.min(1, s.t / HOP);
    const e = ease(k);
    actor.pos = [s.from[0] + (s.seat[0] - s.from[0]) * e, s.from[1] + (s.seat[1] - s.from[1]) * e];
    actor.y = top * k + 0.32 * 4 * k * (1 - k);
    actor.facing = lerpAngle(actor.facing, s.kind === 'sit' ? s.face : toward(s.from, s.seat), Math.min(1, dt * 14));
    s.inAir = k < 1;
    if (k >= 1) {
      a.land = 1;
      s.stage = s.kind === 'bounce' ? 'bounce' : 'sitting';
      if (s.stage === 'sitting' && eyesOn()) actor.look.yaw = s.face; // eyes view: look the way you sat
      s.t = 0; s.n = 0;
      actor.bounce = { uid: s.uid, squash: 1 };
      sfx(s.stage === 'bounce' ? 'boing' : 'thud');
    }
  } else if (s.stage === 'bounce') {
    const n = Math.floor(s.t / BOUNCE);
    const u = (s.t % BOUNCE) / BOUNCE;
    if (n >= 4) { s.stage = 'off'; s.t = 0; actor.y = s.top; return s; }
    actor.pos = s.seat;
    actor.y = s.top + 0.46 * 4 * u * (1 - u);
    if (n !== s.n) { s.n = n; a.land = 1; actor.bounce = { uid: s.uid, squash: 1 }; sfx('boing'); }
    if (n === 3) actor.facing += dt * ((Math.PI * 2) / BOUNCE); // a twirl on the last bounce
    s.inAir = u > 0.12 && u < 0.88;
  } else if (s.stage === 'sitting') {
    actor.pos = s.seat;
    actor.y = sitY;
    actor.facing = lerpAngle(actor.facing, s.face, Math.min(1, dt * 10));
  } else {
    // 'off': hop back down to where we came from
    const k = Math.min(1, s.t / HOP);
    const e = ease(k);
    actor.pos = [s.seat[0] + (s.from[0] - s.seat[0]) * e, s.seat[1] + (s.from[1] - s.seat[1]) * e];
    actor.y = top * (1 - k) + 0.3 * 4 * k * (1 - k);
    actor.facing = lerpAngle(actor.facing, toward(s.seat, s.from), Math.min(1, dt * 12));
    s.inAir = k < 1;
    if (k >= 1) {
      actor.script = null; actor.y = 0; actor.vy = 0; actor.grounded = true; a.land = 1;
      return null;
    }
  }
  return s;
}

export default function Character() {
  useKeyboard();
  const outfit = useGame((s) => s.outfit);
  const look = useGame((s) => s.look);
  const placed = useGame((s) => s.placed);
  const clutterCount = useGame((s) => s.clutter.length);
  const condition = conditionFor(clutterCount).id;
  const { scene: base } = useGLTF(resolveAsset(CHARACTER.base));
  const clothes = useGLTF(CLOTHING.map((c) => resolveAsset(c.file)));
  const { camera } = useThree();

  const rig = useMemo(() => {
    const worn = ['top', 'bottom', 'shoes']
      .map((slot) => outfit[slot] && CLOTHING.findIndex((c) => c.id === outfit[slot]))
      .filter((i) => i !== null && i !== undefined && i >= 0)
      .map((i) => clothes[i].scene);
    return rigCharacter([base, ...worn]);
  }, [base, clothes, outfit.top, outfit.bottom, outfit.shoes]); // eslint-disable-line react-hooks/exhaustive-deps

  // how high the hips are above the feet (to sit them on a seat)
  const hipH = useMemo(() => {
    rig.group.updateWorldMatrix(true, true);
    return rig.bones.hips.getWorldPosition(new THREE.Vector3()).y;
  }, [rig]);
  const placedRef = useRef(placed);
  placedRef.current = placed;

  const currentRoom = useGame((s) => s.currentRoom);
  const blocked = useMemo(() => blockedSet(placed, ROOM, roomObstacles(currentRoom)), [placed, currentRoom]);
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;

  // your look: skin, hair, glasses…
  useEffect(() => { applyLook(rig, look); }, [rig, look]);

  // Face: your resting face, until the room gets messy and the mood shows (team's morph targets)
  useEffect(() => {
    const rest = FACES.find((f) => f.id === look?.face)?.morphs || {};
    const face = { tidy: rest, lived_in: rest, messy: { pout: 0.6 }, very_messy: { sad: 0.8 } }[condition] || rest;
    CHARACTER.expressions.forEach((k) => setMorph(rig.group, 'Face', k, face[k] || 0));
  }, [rig, condition, look?.face]);

  const outer = useRef();
  const anim = useRef({ phase: 0, walkW: 0, crouch: 0, crouchT: 0, land: 0, air: 0, sit: 0, blinkAt: 2 });

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const t = clock.elapsedTime;
    const a = anim.current;
    const B = rig.bones;
    const R = rig.rest;
    const blockedNow = blockedRef.current;

    // 1. get out of the way if furniture was placed on us (with a little hop)
    const script = runScript(dt, a, hipH, placedRef.current);
    if (!script && !isFree(actor.pos[0], actor.pos[1], blockedNow)) {
      actor.pos = nearestFreePoint(actor.pos, blockedNow);
      actor.path = null;
      if (actor.grounded) actor.jumpQueued = true;
    }

    // 2. desired direction: keys (camera-relative) or path following
    const dir = new THREE.Vector2();
    const eyes = eyesOn();
    if (eyes) {
      const turn = (actor.keys.has('tl') ? 1 : 0) - (actor.keys.has('tr') ? 1 : 0);
      actor.look.yaw += turn * EYES.turnSpeed * dt;
    }
    const [sx, sy] = actor.stick;
    if (actor.travelling || script) {
      // fading to the next room, or sitting / bouncing: no walking
    } else if (eyes && (sx || sy)) {
      // analogue joystick: push further to walk faster
      const f = new THREE.Vector3();
      camera.getWorldDirection(f);
      const fwd = new THREE.Vector2(f.x, f.z).normalize();
      const right = new THREE.Vector2(-fwd.y, fwd.x);
      dir.addScaledVector(fwd, -sy).addScaledVector(right, sx);
      actor.path = null; actor.target = null;
    } else if (actor.keys.size && !inputBlocked()) {
      const f = new THREE.Vector3();
      camera.getWorldDirection(f);
      const fwd = new THREE.Vector2(f.x, f.z).normalize();
      const right = new THREE.Vector2(-fwd.y, fwd.x);
      if (actor.keys.has('f')) dir.add(fwd);
      if (actor.keys.has('b')) dir.sub(fwd);
      if (actor.keys.has('r')) dir.add(right);
      if (actor.keys.has('l')) dir.sub(right);
    } else if (actor.path) {
      const [wx, wz] = actor.path[0];
      const to = new THREE.Vector2(wx - actor.pos[0], wz - actor.pos[1]);
      if (to.length() < 0.06) {
        actor.path.shift();
        if (!actor.path.length) {
          actor.path = null; actor.target = null;
          const then = actor.onArrive; actor.onArrive = null;
          if (then) then();
        }
      } else dir.copy(to);
    }
    let moved = 0;
    if (dir.lengthSq() > 0.0004 && a.crouchT <= 0) {
      const amount = Math.min(1, dir.length());
      const analogue = eyes && (sx || sy);
      dir.normalize();
      const step = MOVE.speed * dt * (analogue ? amount : 1);
      const before = actor.pos;
      actor.pos = moveWithCollision(actor.pos, dir.x * step, dir.y * step, blockedNow);
      moved = Math.hypot(actor.pos[0] - before[0], actor.pos[1] - before[1]);
      actor.facing = lerpAngle(actor.facing, Math.atan2(dir.x, dir.y), Math.min(1, dt * 12));
      if (moved < step * 0.05 && actor.path) {
        // stuck: give up (but if we're nearly there, still do what we came for)
        const end = actor.path[actor.path.length - 1];
        const then = Math.hypot(end[0] - actor.pos[0], end[1] - actor.pos[1]) < 0.6 ? actor.onArrive : null;
        actor.path = null; actor.target = null; actor.onArrive = null;
        if (then) then();
      }
    }
    actor.moving = moved > 0.0005;
    if (eyes && actor.eyesReady) actor.facing = actor.look.yaw; // the body turns with your head

    // walked into a doorway → next room (or a "locked" note)
    const door = script ? null : doorAt(useGame.getState().currentRoom, actor.pos);
    if (door) stepIntoDoor(door); else clearLockedNotice();

    // 3. jump: short crouch, then launch; squash on landing
    if (actor.jumpQueued && !script) {
      actor.jumpQueued = false;
      if (actor.grounded && a.crouchT <= 0) a.crouchT = 0.09;
    }
    let launch = false;
    if (a.crouchT > 0) { a.crouchT -= dt; if (a.crouchT <= 0) launch = true; }
    if (!script) {
      const j = stepJump(actor, dt, launch);
      actor.y = j.y; actor.vy = j.vy; actor.grounded = j.grounded;
      if (j.landed) { a.land = 1; sfx('plop'); }
    }
    a.land = Math.max(0, a.land - dt / 0.16);
    const crouchTarget = a.crouchT > 0 ? 1 : 0;
    a.crouch += (crouchTarget - a.crouch) * Math.min(1, dt * 30);
    const airTarget = script ? (script.inAir ? 1 : 0) : actor.grounded ? 0 : 1;
    a.sit += ((script?.stage === 'sitting' ? 1 : 0) - a.sit) * Math.min(1, dt * 12);
    a.air += (airTarget - a.air) * Math.min(1, dt * 14);

    // 4. gait
    a.phase += (moved / STRIDE) * Math.PI * 2;
    a.walkW += ((actor.moving ? 1 : 0) - a.walkW) * Math.min(1, dt * 10);
    if (actor.debugPose) Object.assign(a, actor.debugPose); // automated pose checks only
    const w = a.walkW * (1 - a.air);
    const sL = Math.sin(a.phase);
    const sR = Math.sin(a.phase + Math.PI);
    const squash = Math.max(a.crouch, a.land);

    // reset pose
    for (const [name, b] of Object.entries(B)) { b.rotation.set(0, 0, 0); b.position.copy(R[name]); }
    const breathe = Math.sin(t * 1.8);

    B.hips.position.y += Math.abs(Math.cos(a.phase)) * 0.018 * w - 0.008 * w + breathe * 0.002 * (1 - w) - squash * 0.05;
    B.hips.rotation.y = sL * 0.09 * w;
    actor.bob = B.hips.position.y - R.hips.y;
    rig.group.visible = !eyes; // you are inside the head: hide the body
    B.spine.rotation.x = 0.07 * w + squash * 0.18 - a.air * 0.08;
    B.chest.rotation.y = -sL * 0.12 * w;
    B.chest.rotation.x = breathe * 0.02 * (1 - w);
    B.head.rotation.z = Math.sin(t * 0.7) * 0.035 * (1 - w);
    B.head.rotation.x = -squash * 0.12 + a.air * -0.1;
    B.spine.rotation.x -= a.sit * 0.12;

    for (const [side, s, sw] of [['L', 1, sL], ['R', -1, sR]]) {
      // legs: swing, lift the knee on the forward swing; tuck in the air; bend on crouch/land
      B[`thigh_${side}`].rotation.x = -sw * 0.55 * w - a.air * 0.75 - squash * 0.55;
      B[`shin_${side}`].rotation.x = Math.max(0, Math.cos(a.phase + (side === 'L' ? 0 : Math.PI))) * 0.75 * w + a.air * 1.15 + squash * 1.05;
      // arms: counter-swing; raise sideways when jumping
      B[`upperArm_${side}`].rotation.x = sw * 0.5 * w + breathe * 0.03 * (1 - w) + squash * 0.35;
      B[`upperArm_${side}`].rotation.z = s * (a.air * 0.85 + 0.02 * breathe * (1 - w));
      B[`lowerArm_${side}`].rotation.x = -0.3 * w - a.air * 0.3;
      if (a.sit > 0.001) {
        // sitting: thighs forward, shins down, hands in the lap
        B[`thigh_${side}`].rotation.x += (-1.5 - B[`thigh_${side}`].rotation.x) * a.sit;
        B[`shin_${side}`].rotation.x += (1.45 + Math.sin(t * 2.2 + (side === 'L' ? 0 : 1.6)) * 0.12 - B[`shin_${side}`].rotation.x) * a.sit;
        B[`upperArm_${side}`].rotation.x += (0.45 - B[`upperArm_${side}`].rotation.x) * a.sit;
        B[`lowerArm_${side}`].rotation.x += (-0.5 - B[`lowerArm_${side}`].rotation.x) * a.sit;
      }
    }

    // blink
    if (t > a.blinkAt) {
      setMorph(rig.group, 'Face', 'blink', t < a.blinkAt + 0.12 ? 1 : (FACES.find((f) => f.id === useGame.getState().look?.face)?.morphs.blink || 0));
      if (t > a.blinkAt + 0.12) a.blinkAt = t + 2.5 + Math.random() * 2.5;
    }

    if (outer.current) {
      outer.current.position.set(actor.pos[0], actor.y, actor.pos[1]);
      outer.current.rotation.y = actor.facing;
      // screen position of the chest, for automated visual checks
      const v = new THREE.Vector3(actor.pos[0], actor.y + 0.45, actor.pos[1]).project(camera);
      actor.screen = [(v.x + 1) / 2, (1 - v.y) / 2];
      // for automated checks: world point → [0..1] screen position
      if (!window.__mimoProject) window.__mimoProject = (x, y, z) => { const q = new THREE.Vector3(x, y, z).project(camera); return [(q.x + 1) / 2, (1 - q.y) / 2]; };
    }
  });

  const onClick = (e) => {
    if (e.delta > CLICK_SLOP || useUI.getState().placement || eyesOn()) return;
    e.stopPropagation();
    useUI.getState().setCatalogueTab('clothing');
    useUI.getState().openPanel('catalogue');
  };
  return (
    <group ref={outer}>
      <primitive object={rig.group} onClick={onClick} />
    </group>
  );
}

/* ── Eyes view camera: first person, drag to look ───── */
// Start looking into the room, at the middle of the furniture (the diorama's default
// facing points at the open sides, which would show a blank corner).
function startingYaw() {
  const placed = useGame.getState().placed.filter((p) => p.pos && p.layer !== 'wall');
  const pts = placed.map((p) => [p.pos[0] - ROOM.cols / 2, p.pos[1] - ROOM.rows / 2]);
  const [tx, tz] = pts.length
    ? [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length]
    : [0, 0];
  const dx = tx - actor.pos[0];
  const dz = tz - actor.pos[1];
  return Math.hypot(dx, dz) < 0.3 ? actor.facing : Math.atan2(dx, dz);
}

const smoothstep = (t) => t * t * (3 - 2 * t);
export function EyesCamera() {
  const { camera, gl } = useThree();
  const from = useRef(null);
  const blend = useRef(0);
  const tmp = useMemo(() => ({ eye: new THREE.Vector3(), at: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0) }), []);

  useEffect(() => {
    from.current = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
    blend.current = 0;
    // sitting: look where you're facing (at the TV, say); otherwise into the room
    actor.look.yaw = actor.script?.stage === 'sitting' ? actor.facing : startingYaw();
    actor.look.pitch = -0.08;
    actor.eyesReady = true;
    const el = gl.domElement;
    let drag = null;
    const down = (e) => { if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      actor.look.yaw -= dx * EYES.lookSpeed;
      actor.look.pitch = Math.max(-EYES.maxPitch, Math.min(EYES.maxPitch, actor.look.pitch - dy * EYES.lookSpeed));
    };
    const up = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
    el.style.touchAction = 'none';
    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.style.cursor = '';
      actor.stick = [0, 0];
      actor.eyesReady = false;
      // hand the diorama camera back exactly where it was
      camera.position.copy(from.current.pos);
      camera.quaternion.copy(from.current.quat);
      camera.fov = from.current.fov;
      camera.updateProjectionMatrix();
    };
  }, [camera, gl]);

  const eyeY = useRef(null);
  useFrame((_, rawDt) => {
    if (!from.current) return;
    blend.current = Math.min(1, blend.current + rawDt / EYES.enterSeconds);
    const k = smoothstep(blend.current);
    const { yaw, pitch } = actor.look;
    // seated eyes sit lower than standing ones
    const sitting = actor.script?.stage === 'sitting';
    const want = sitting ? actor.script.top + 0.62 : EYES.height + actor.y + actor.bob * 0.6;
    eyeY.current = eyeY.current == null ? want : eyeY.current + (want - eyeY.current) * Math.min(1, rawDt * (sitting ? 8 : 30));
    tmp.eye.set(actor.pos[0], eyeY.current, actor.pos[1]);
    tmp.at.set(tmp.eye.x + Math.sin(yaw) * Math.cos(pitch), tmp.eye.y + Math.sin(pitch), tmp.eye.z + Math.cos(yaw) * Math.cos(pitch));
    tmp.m.lookAt(tmp.eye, tmp.at, tmp.up);
    tmp.q.setFromRotationMatrix(tmp.m);
    camera.position.lerpVectors(from.current.pos, tmp.eye, k);
    camera.quaternion.slerpQuaternions(from.current.quat, tmp.q, k);
    const fov = from.current.fov + (EYES.fov - from.current.fov) * k;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  });
  return null;
}

/* ── Tap target marker ──────────────────────────────── */
export function WalkMarker() {
  const ref = useRef();
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    m.visible = !!actor.target;
    if (actor.target) {
      m.position.set(actor.target[0], 0.012, actor.target[1]);
      const k = 1 + Math.sin(clock.elapsedTime * 6) * 0.08;
      m.scale.set(k, k, k);
    }
  });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} raycast={() => null} visible={false}>
      <ringGeometry args={[0.12, 0.17, 32]} />
      <meshBasicMaterial color="#B4C2CB" transparent opacity={0.9} depthWrite={false} />
    </mesh>
  );
}

/* ── Capybara: follows the character, mood follows the room ── */
export function Pet() {
  const clutterCount = useGame((s) => s.clutter.length);
  const placed = useGame((s) => s.placed);
  const condition = conditionFor(clutterCount).id;
  const root = useModel(PET.file);
  const room = useGame((s) => s.currentRoom);
  const blocked = useMemo(() => blockedSet(placed, ROOM, roomObstacles(room)), [placed, room]);
  const ref = useRef();
  const inner = useRef();
  const st = useRef({ pos: [actor.pos[0] + 0.7, actor.pos[1] + 0.5], facing: Math.PI / 4 + 0.4, moving: 0, phase: 0, treat: 0 });
  // a treat or a cuddle: happy face (and the apple) for a moment, with hearts
  const [treatAt, setTreatAt] = useState(0);
  const [fed, setFed] = useState(false);
  const treating = treatAt > 0;
  useEffect(() => {
    if (!treatAt) return undefined;
    const id = setTimeout(() => setTreatAt(0), 2800);
    return () => clearTimeout(id);
  }, [treatAt]);
  const hungry = useGame((s) => choreOpen(s, 'feed_capy'));
  const sad = useGame((s) => capySad(s.chores?.list)); // a forgotten feed or cuddle

  useEffect(() => {
    const look = treating ? { mood: { happy: 1 }, show: fed ? ['Capy_Apple', 'Capy_Blush'] : ['Capy_Blush'] }
      : sad ? { mood: { sad: 1 }, show: ['Capy_Tears'] } : {
      tidy: { mood: { happy: 1 }, show: ['Capy_Apple', 'Capy_Blush'] },
      lived_in: { mood: { happy: 0.4 }, show: ['Capy_Apple'] },
      messy: { mood: { sad: 0.8 }, show: ['Capy_Sweat'] },
      very_messy: { mood: { sick: 1 }, show: ['Capy_Apple_Rotten', 'Capy_Bandage', 'Capy_Tears'] },
    }[condition];
    PET.moods.forEach((m) => setMorph(root, 'Capy_Face', m, look.mood[m] || 0));
    // (the look above is the room's mood unless there's a treat going on)
    const props = Object.values(PET.props);
    root.traverse((o) => {
      if (!o.isMesh) return;
      const match = props.filter((pre) => o.name.startsWith(pre)).sort((x, y) => y.length - x.length)[0];
      if (match) o.visible = look.show.includes(match);
    });
  }, [root, condition, treating, fed, sad]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const s = st.current;
    actor.petPos = s.pos;
    if (actor.petTreat && actor.petTreat.at !== s.treat) { s.treat = actor.petTreat.at; setFed(!!actor.petTreat.feed); setTreatAt(performance.now()); }
    if (actor.petTeleport) {
      // came through a door: the capybara comes too
      actor.petTeleport = false;
      // beside you and a little ahead (behind you is the wall)
      s.pos = [actor.pos[0] + Math.sin(actor.facing) * 0.35 + Math.cos(actor.facing) * 0.5, actor.pos[1] + Math.cos(actor.facing) * 0.35 - Math.sin(actor.facing) * 0.5];
      s.facing = actor.facing;
    }
    // aim for a spot just behind-and-beside the character
    const back = [-Math.sin(actor.facing), -Math.cos(actor.facing)];
    const side = [Math.cos(actor.facing), -Math.sin(actor.facing)];
    const goal = [actor.pos[0] + back[0] * 0.55 + side[0] * 0.35, actor.pos[1] + back[1] * 0.55 + side[1] * 0.35];
    const dx = goal[0] - s.pos[0];
    const dz = goal[1] - s.pos[1];
    const dist = Math.hypot(dx, dz);
    const near = Math.hypot(actor.pos[0] - s.pos[0], actor.pos[1] - s.pos[1]);
    const shouldMove = dist > (s.moving ? 0.12 : 0.45) && near > 0.38;
    let moved = 0;
    if (shouldMove) {
      const step = Math.min(dist, MOVE.speed * 1.05 * dt);
      const before = s.pos;
      s.pos = moveWithCollision(s.pos, (dx / dist) * step, (dz / dist) * step, blocked);
      if (!isFree(s.pos[0], s.pos[1], blocked)) s.pos = nearestFreePoint(s.pos, blocked);
      moved = Math.hypot(s.pos[0] - before[0], s.pos[1] - before[1]);
      s.facing = lerpAngle(s.facing, Math.atan2(dx, dz), Math.min(1, dt * 8));
    } else {
      // idle: turn to look at the character
      s.facing = lerpAngle(s.facing, Math.atan2(actor.pos[0] - s.pos[0], actor.pos[1] - s.pos[1]), Math.min(1, dt * 2));
    }
    s.moving = moved > 0.0005;
    s.phase += moved * 28;
    if (ref.current) {
      ref.current.position.set(s.pos[0], 0, s.pos[1]);
      ref.current.rotation.y = s.facing;
    }
    if (inner.current) {
      const excited = actor.script?.kind === 'bounce' || (treatAt && performance.now() - treatAt < 1600);
      const hop = s.moving ? Math.abs(Math.sin(s.phase)) * 0.035 : excited ? Math.abs(Math.sin(clock.elapsedTime * 7)) * 0.07 : Math.max(0, Math.sin(clock.elapsedTime * 1.6)) * 0.012;
      inner.current.position.y = hop;
      inner.current.rotation.z = s.moving ? Math.sin(s.phase) * 0.06 : 0;
    }
  });

  const click = (e) => {
    e.stopPropagation();
    const list = useGame.getState().chores?.list || [];
    const open = list.find((t) => !t.done && (t.id === 'feed_capy' || t.id === 'cuddle_capy'));
    petCapybara(open?.id || null); // no to-do? a cuddle anyway
  };
  return (
    <group ref={ref}>
      <group ref={inner} scale={1.25} onClick={click} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
        <primitive object={root} />
      </group>
      <Burst at={[0, 0.5, 0]} name="heart" startedAt={treatAt} count={6} life={1.4} up={0.45} out={0.14} size={0.07} />
      {!treating && (hungry || sad) && <ThoughtBubble emoji={hungry ? '🍎' : '💔'} />}
    </group>
  );
}

/** A little thought bubble over the capybara ("I'm hungry"). */
const bubbleTex = {};
function ThoughtBubble({ emoji }) {
  const ref = useRef();
  const map = useMemo(() => {
    if (bubbleTex[emoji]) return bubbleTex[emoji];
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#FFFDF8'; x.strokeStyle = '#D6B4B0'; x.lineWidth = 5;
    x.beginPath(); x.arc(64, 54, 44, 0, Math.PI * 2); x.fill(); x.stroke();
    x.beginPath(); x.arc(40, 106, 10, 0, Math.PI * 2); x.fill(); x.stroke();
    x.beginPath(); x.arc(26, 122, 5, 0, Math.PI * 2); x.fill();
    x.font = '50px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(emoji, 64, 58);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return (bubbleTex[emoji] = t);
  }, [emoji]);
  useFrame(({ clock }) => { if (ref.current) ref.current.position.y = 0.86 + Math.sin(clock.elapsedTime * 2) * 0.03; });
  return (
    <sprite ref={ref} position={[0.12, 0.86, 0]} scale={[0.27, 0.27, 0.27]} raycast={() => null}>
      <spriteMaterial map={map} transparent depthWrite={false} />
    </sprite>
  );
}

// preload clothing so outfit changes are instant
CLOTHING.forEach((c) => useGLTF.preload(resolveAsset(c.file)));
