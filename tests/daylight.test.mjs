// Day and night outside the window follow the player's local hour. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { skyAt, roomLight } from '../src/game/logic/daylight.js';

test('noon is day, midnight is night, dusk is in between', () => {
  assert.equal(skyAt(12).night, 0);
  assert.equal(skyAt(0).night, 1);
  assert.ok(skyAt(19.5).night > 0 && skyAt(19.5).night < 1);
  assert.equal(skyAt(12).body.moon, false);
  assert.equal(skyAt(23).body.moon, true);
  assert.ok(skyAt(12.5).body.y > skyAt(7).body.y, 'the sun is highest around midday');
});

test('the room stays playable at night, just softer', () => {
  const day = roomLight(skyAt(12));
  const night = roomLight(skyAt(2));
  assert.ok(night.ambient < day.ambient && night.ambient > 0.5);
  assert.ok(night.sun < day.sun);
});

test('hours wrap around midnight', () => {
  assert.deepEqual(skyAt(25).top, skyAt(1).top);
  assert.deepEqual(skyAt(-1).top, skyAt(23).top);
});
