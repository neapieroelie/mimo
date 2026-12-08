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

test('one room per level, in the order asked for', () => {
  assert.deepEqual(LEVELS.map((l) => l.room), ['bedroom', 'bathroom', 'living_room', 'kitchen', 'office']);
  for (const l of LEVELS) assert.equal(roomById[l.room].level, l.level);
  assert.equal(isRoomUnlocked('bathroom', 1), false);
  assert.equal(isRoomUnlocked('bathroom', 2), true);
});

test('rooms have their own sizes: the bathroom is small, the living room is the biggest', () => {
  const area = (id) => geomFor(id).cols * geomFor(id).rows;
  assert.ok(area('bathroom') < area('bedroom'));
  assert.ok(ROOMS.every((r) => area(r.id) <= area('living_room')));
  assert.ok(new Set(ROOMS.map((r) => area(r.id))).size >= 3);
});

test('house plan: rooms don’t overlap, connected rooms touch, doors fit their shared wall', () => {
  for (const a of ROOMS) for (const b of ROOMS) {
    if (a.id >= b.id) continue;
    const A = houseRect(a.id); const B = houseRect(b.id);
    const overlap = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0) > 0 && Math.min(A.z1, B.z1) - Math.max(A.z0, B.z0) > 0;
    assert.ok(!overlap, `${a.id} and ${b.id} overlap`);
  }
  const pairs = HOUSE.doors.map((d) => [...d.rooms].sort().join('|'));
  assert.equal(new Set(pairs).size, pairs.length, 'one way through per pair');
  for (const d of HOUSE.doors) {
    const sw = sharedWall(d.rooms[0], d.rooms[1]);
    assert.ok(sw, `${d.rooms} touch`);
    assert.ok(d.at - 0.5 >= sw.span[0] && d.at + 0.5 <= sw.span[1], `${d.rooms}: the door is on the shared wall`);
    if (d.open) assert.ok(d.open.from >= sw.span[0] && d.open.to <= sw.span[1], `${d.rooms}: the bar is on the shared wall`);
  }
  assert.deepEqual(neighbours('bedroom').sort(), ['bathroom', 'living_room']);
});

test('each new room is reachable through rooms already open', () => {
  for (const l of LEVELS.slice(1)) {
    const open = new Set(LEVELS.filter((x) => x.level < l.level).map((x) => x.room));
    assert.ok(neighbours(l.room).some((n) => open.has(n)), `${l.room} connects to an open room`);
  }
});

test('a door is in the same place from both sides', () => {
  const opposite = { back: 'front', front: 'back', left: 'right', right: 'left' };
  for (const d of HOUSE.doors) {
    const [a, b] = d.rooms;
    const ab = doorsFor(a).find((x) => x.to === b);
    const ba = doorsFor(b).find((x) => x.to === a);
    assert.equal(ba.wall, opposite[ab.wall]);
    const base = (id, wall) => (wall === 'left' || wall === 'right' ? houseRect(id).z0 : houseRect(id).x0);
    assert.equal(base(a, ab.wall) + ab.along, base(b, ba.wall) + ba.along, 'same spot in the house');
  }
});

test('the kitchen is open to the living room: a bar with a gap, blocked except the gap', () => {
  const link = HOUSE.doors.find((d) => d.rooms.includes('kitchen'));
  assert.ok(link.open, 'open plan');
  for (const id of ['kitchen', 'living_room']) {
    const d = doorsFor(id).find((x) => x.open);
    assert.ok(d, `${id} has the opening`);
    assert.ok(roomObstacles(id).length === 1, `${id}: the bar is something you bump into`);
    // a frame can’t hang over the bar
    if (d.wall === 'left' || d.wall === 'back') {
      assert.equal(resolvePlacement([], 'set01_wavy_frame', { wall: d.wall, along: (d.open.from + d.open.to) / 2, doorways: doorwaysFor(id) }, geomFor(id)).valid, false);
    }
  }
});

test('every room’s basics fit: nothing blocks a doorway, and you can walk between all its doors', () => {
  for (const r of ROOMS) {
    const room = geomFor(r.id);
    const placed = layOut(r.id);
    const blocked = blockedSet(placed, room, roomObstacles(r.id));
    const doors = doorsFor(r.id);
    for (const a of doors) {
      assert.ok(isFree(...arrivalFor(a).pos, blocked, room), `${r.id}: room to stand inside the ${a.to} door`);
      for (const b of doors) {
        if (a === b) continue;
        const path = findPath(arrivalFor(a).pos, doorApproachPoint(b), blocked, room);
        assert.ok(path && path.length, `${r.id}: ${a.to} door → ${b.to} door`);
        // there's a walkable path (and the doorway itself lets the body through)
        assert.equal(doorAt(r.id, path.at(-1))?.to, b.to, `${r.id}: path reaches the ${b.to} door`);
      }
    }
  }
});

test('furniture can’t block a door; rugs can run under; another room’s doorway is fine here', () => {
  const room = geomFor('living_room');
  const back = doorsFor('living_room').find((d) => d.wall === 'back');
  const doorways = doorwaysFor('living_room');
  assert.equal(resolvePlacement([], 'set01_flower_table', { pos: [back.along, 0.5], doorways }, room).valid, false);
  assert.equal(resolvePlacement([], 'set01_checkered_rug', { pos: [back.along, 1.0], doorways }, room).valid, true);
  assert.equal(resolvePlacement([], 'set01_flower_table', { pos: [back.along, 1.5], doorways }, room).valid, true);
});

test('walking into any doorway finds its door; arriving does not bounce you back', () => {
  for (const r of ROOMS) {
    const room = geomFor(r.id);
    for (const d of doorsFor(r.id)) {
      const p = doorApproachPoint(d);
      assert.equal(doorAt(r.id, p)?.to, d.to, `${r.id} → ${d.to} (${d.wall})`);
      assert.equal(isFree(p[0], p[1], [], room), true, 'the body can stand there');
      assert.equal(doorAt(r.id, arrivalFor(d).pos), null);
      const { pos, facing } = arrivalFor(d);
      const ahead = [pos[0] + Math.sin(facing), pos[1] + Math.cos(facing)];
      assert.ok(Math.hypot(...ahead) < Math.hypot(...pos), `${r.id}: arriving faces into the room`);
    }
  }
  assert.equal(entryDoor('bathroom', 'bedroom').to, 'bedroom');
  assert.equal(entryDoor('kitchen', 'living_room').to, 'living_room');
});

test('old saves: what no longer fits a smaller room is put away, with whatever sits on it', () => {
  // a 6 × 6 bathroom from before: a table in the far corner, with a candle on it
  const placed = [
    { uid: 'a', itemId: 'set01_flower_table', layer: 'floor', pos: [5.5, 5.5], deg: 0 },
    { uid: 'b', itemId: 'set02_candle', layer: 'surface', surfaceOf: 'a', local: [0, 0], deg: 0 },
    { uid: 'c', itemId: 'set01_flower_table', layer: 'floor', pos: [1.5, 1.5], deg: 0 },
  ];
  const { placed: kept, removed } = fitToRoom(placed, 'bathroom');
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

test('room basics unlock with their room', async () => {
  const { unlockedAt, requiredLevel } = await import('../src/game/logic/progression.js');
  assert.ok(unlockedAt(1).furniture.has('basic_wardrobe'));
  assert.ok(!unlockedAt(1).furniture.has('basic_toilet'));
  assert.ok(unlockedAt(2).furniture.has('basic_toilet'));
  assert.equal(requiredLevel('basic_stove'), 4);
  assert.equal(requiredLevel('basic_office_desk'), 5);
  assert.ok(furnitureById.basic_dining_chair.seat && furnitureById.basic_dining_table.tuck);
});
