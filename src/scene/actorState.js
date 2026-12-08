// Live (non-saved) state of the character, shared by the 3D scene, HUD and pet.
import { ACTOR_SPOTS, ROOM } from '../config/room.js';

const start = [(ACTOR_SPOTS.character[0] - 0.5) * ROOM.cols, (ACTOR_SPOTS.character[1] - 0.5) * ROOM.rows];

export const actor = {
  pos: [...start],      // world x, z
  y: 0,                 // height above floor (jumping)
  vy: 0,
  grounded: true,
  facing: Math.PI / 4,  // radians; 0 = facing +Z
  moving: false,
  path: null,           // [[x, z], …] waypoints for tap-to-walk
  target: null,         // last tapped point (for the marker)
  keys: new Set(),      // held movement keys
  jumpQueued: false,
  look: { yaw: Math.PI / 4, pitch: 0 }, // eyes view: yaw 0 = looking along +Z
  stick: [0, 0],        // on-screen joystick (eyes view, touch): x right, y down, −1..1
  bob: 0,               // vertical body bob from the gait, for the eyes camera
  travelling: false,    // fading through a door
  petTeleport: false,   // the pet should jump to the character (after a door)
  lockedNoticeFor: null,
  onArrive: null,       // called when a tap-to-walk path ends (walking over to use something)
  script: null,         // sitting / bouncing: { kind, uid, seat, top, from, face, stage, t }
  bounce: { uid: null, squash: 0 },
  eyesReady: false,     // the eyes camera has set where you look // the bed you're bouncing on squashes by this much (0..1)
};

export function queueJump() { actor.jumpQueued = true; }
export function walkTo(path, point) { if (actor.travelling) return; actor.onArrive = null; actor.path = path && path.length ? path : null; actor.target = actor.path ? point : null; }

// exposed for automated browser checks (tools/e2e_walk.py); read-only use
if (typeof window !== 'undefined') window.__mimoActor = actor;
