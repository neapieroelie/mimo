// Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVE, isFree, moveWithCollision, findPath, nearestFreePoint, stepJump, clampToRoom, blockedSet } from '../src/game/logic/movement.js';

const room = { cols: 6, rows: 5 };
const none = [];
// a row of shelves across x = 3 (world x ≈ 0), leaving a gap at the front
const wall = blockedSet([0.5, 1.5, 2.5, 3.5].map((z, i) => ({ uid: `s${i}`, itemId: 'basic_bookshelf', layer: 'floor', pos: [3.3, z], deg: 90 })), room);

test('walls keep the body inside the room', () => {
  assert.equal(isFree(0, 0, none, room), true);
  assert.equal(isFree(2.9, 0, none, room), false); // closer than MOVE.radius to the right wall
  assert.deepEqual(moveWithCollision([2.7, 0], 0.5, 0, none, room), [2.7, 0]);
});

test('blocked moves slide along the obstacle', () => {
  const p = moveWithCollision([-0.6, -0.5], 0.5, 0.2, wall, room);
  assert.ok(p[0] < -0.3, 'did not pass through');
  assert.ok(p[1] > -0.5, 'kept the sideways part');
});

test('findPath goes around furniture and ends on the tapped point', () => {
  const from = [-2, -2];
  const to = [2, -2];
  const path = findPath(from, to, wall, room);
  assert.ok(path && path.length >= 2);
  assert.deepEqual(path.at(-1), to);
  // every leg is walkable
  let a = from;
  for (const b of path) {
    for (let t = 0; t <= 1; t += 0.05) assert.ok(isFree(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, wall, room), `leg ${a} → ${b}`);
    a = b;
  }
  assert.ok(path.some(([, z]) => z > 1.2), 'went round through the gap at the front');
});

test('findPath to a blocked spot stops at the nearest free point', () => {
  const path = findPath([-2, 0], [0.3, 0], wall, room);
  assert.ok(path);
  const [x, z] = path.at(-1);
  assert.equal(isFree(x, z, wall, room), true);
});

test('tapped points near a wall are pulled in', () => {
  const [x, z] = clampToRoom([3, -2.5], room);
  assert.equal(isFree(x, z, none, room), true);
});

test('nearestFreePoint pushes the character off new furniture', () => {
  const [x, z] = nearestFreePoint([0.3, -1], wall, room);
  assert.equal(isFree(x, z, wall, room), true);
  assert.ok(Math.hypot(x - 0.3, z + 1) <= 0.8);
});

test('jump rises, lands, and only launches from the ground', () => {
  let s = { y: 0, vy: 0, grounded: true };
  let r = stepJump(s, 1 / 60, true);
  assert.equal(r.launched, true);
  let peak = 0, frames = 0, landed = false;
  s = r;
  while (!landed && frames < 300) {
    r = stepJump(s, 1 / 60, true);
    assert.equal(r.launched, false);
    peak = Math.max(peak, r.y); landed = r.landed; s = r; frames++;
  }
  assert.equal(landed, true);
  const expected = MOVE.jumpSpeed ** 2 / (2 * MOVE.gravity);
  assert.ok(Math.abs(peak - expected) < 0.03, `peak ${peak} ≈ ${expected}`);
  assert.equal(s.y, 0);
});
