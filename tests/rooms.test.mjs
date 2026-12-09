// Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS, HOUSE, roomById } from '../src/config/rooms.js';
import { LEVELS, STARTING_ROOM } from '../src/config/progression.js';
import {
  doorsFor, doorAt, doorApproachPoint, arrivalFor, entryDoor, isRoomUnlocked, doorwaysFor, neighbours,
  sharedWall, houseRect, geomFor, fitToRoom, roomObstacles,
} from '../src/game/logic/rooms.js';
import { resolvePlacement } from '../src/game/logic/placement.js';
import { turn, overlaps } from '../src/game/logic/shapes.js';
import { findClutterSpot } from '../src/game/logic/clutter.js';
import { isFree, blockedSet, findPath } from '../src/game/logic/movement.js';
import { furnitureById } from '../src/config/assets.js';

/** Lay a room out the way the store does (layout entries → placed). */
function layOut(roomId) {
  const room = geomFor(roomId);
  const doorways = doorwaysFor(roomId);
  const layout = [...(roomId === 'bedroom' ? STARTING_ROOM : []), ...roomById[roomId].basics];
  const placed = [];
  for (const s of layout) {
    let opts = { pos: s.pos, deg: s.deg || 0, wall: s.wall, along: s.along };
    if (s.on) {
      const host = placed.find((p) => p.itemId === s.on);
      const [lx, lz] = turn(s.local, host.deg);
      opts = { pos: [host.pos[0] + lx, host.pos[1] + lz], deg: host.deg };
    }
    const r = resolvePlacement(placed, s.itemId, { ...opts, doorways }, room);
    assert.ok(r.valid, `${roomId}: ${s.itemId} at ${JSON.stringify(opts)} — ${r.reason}`);
    placed.push({ uid: `${placed.length}`, ...r.placement });
  }
  return placed;
}

test('Mimo is one room: the bedroom, open from the start, with no doors', () => {
  assert.deepEqual(ROOMS.map((r) => r.id), ['bedroom']);
  assert.equal(isRoomUnlocked('bedroom', 1), true);
  assert.deepEqual(HOUSE.doors, []);
  assert.deepEqual(doorsFor('bedroom'), []);
});

test('you start in an empty room', () => {
  assert.deepEqual(STARTING_ROOM, []);
  assert.deepEqual(roomById.bedroom.basics, []);
  assert.deepEqual(layOut('bedroom'), []);
});

test('old saves: what no longer fits a smaller room is put away, with whatever sits on it', () => {
  // a 6 × 6 room from before (the bedroom is 6 × 5 now): a table in the far corner, with a candle on it
  const placed = [
    { uid: 'a', itemId: 'set01_flower_table', layer: 'floor', pos: [5.5, 5.5], deg: 0 },
    { uid: 'b', itemId: 'set02_candle', layer: 'surface', surfaceOf: 'a', local: [0, 0], deg: 0 },
    { uid: 'c', itemId: 'set01_flower_table', layer: 'floor', pos: [1.5, 1.5], deg: 0 },
  ];
  const { placed: kept, removed } = fitToRoom(placed, 'bedroom');
  assert.deepEqual(kept.map((p) => p.uid), ['c']);
  assert.equal(removed.length, 2);
});

test('clutter never lands in a doorway, in any room', () => {
  for (const r of ROOMS) {
    const room = geomFor(r.id);
    const { rects } = doorwaysFor(r.id);
    let clutter = [];
    for (let i = 0; i < 10; i++) {
      const spot = findClutterSpot([], clutter, { rects }, 1000 + i * 7, room);
      if (!spot) break;
      assert.ok(!rects.some((o) => overlaps(o, { c: [spot.x, spot.z], hw: 0.1, hd: 0.1, deg: 0 })), `${r.id}: clutter in a doorway`);
      clutter = [...clutter, { id: `c${i}`, spot }];
    }
    assert.ok(clutter.length >= 4, `${r.id}: room for some clutter`);
  }
});

test('five bedroom levels: plain basics first, more accessories every level, no bathroom or kitchen fixtures', async () => {
  const { unlockedAt, requiredLevel } = await import('../src/game/logic/progression.js');
  assert.equal(LEVELS.length, 5);
  for (const id of ['basic_bed', 'basic_desk', 'basic_chair', 'basic_wardrobe']) assert.equal(requiredLevel(id), 1, id);
  assert.equal(requiredLevel('set02_fluffy_bed'), 2, 'the cute bed comes after the plain one');
  assert.ok(unlockedAt(1).furniture.has('basic_bed'));
  for (const id of ['basic_toilet', 'basic_shower', 'basic_bathtub', 'basic_stove', 'basic_fridge', 'basic_kitchen_sink', 'set03_l_couch']) assert.equal(requiredLevel(id), null, id);
  const acc = LEVELS.map((l) => l.accessories.length);
  assert.ok(acc.every((n, i) => i === 0 || n > acc[i - 1]), `accessories grow each level: ${acc}`);
  assert.ok(LEVELS.every((l) => l.unlocks.length >= 5), 'every level brings furniture');
  const all = LEVELS.flatMap((l) => [...l.unlocks, ...l.accessories]);
  assert.equal(new Set(all).size, all.length, 'each piece unlocks once');
});
