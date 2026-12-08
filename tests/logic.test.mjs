// Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelForPoints, levelInfo, levelsGained, pointsForAssessment, cleaningCost, unlockedAt } from '../src/game/logic/progression.js';
import { resolvePlacement, snapPlacement, seatSpots } from '../src/game/logic/placement.js';
import { itemObb, extent } from '../src/game/logic/shapes.js';
import { pickClutter, findClutterSpot, relocateCovered, conditionFor } from '../src/game/logic/clutter.js';
import { normalizeReceipt, receiptFingerprint, scrubSensitive } from '../src/game/logic/receipts.js';
import { demoAssess } from '../src/ai/demo.js';
import { LEVELS, STARTING_ROOM } from '../src/config/progression.js';
import { furnitureById, clutterById } from '../src/config/assets.js';

test('levels follow thresholds', () => {
  assert.equal(levelForPoints(0), 1);
  assert.equal(levelForPoints(LEVELS[1].threshold), 2);
  assert.equal(levelForPoints(99999), LEVELS.at(-1).level);
  assert.equal(levelInfo(99999).isMax, true);
  assert.deepEqual(levelsGained(0, LEVELS[2].threshold).map((l) => l.level), [2, 3]);
});

test('config references real assets', () => {
  for (const l of LEVELS) for (const id of l.unlocks) assert.ok(furnitureById[id], `missing furniture ${id}`);
  for (const s of STARTING_ROOM) assert.ok(unlockedAt(1).furniture.has(s.itemId), `${s.itemId} not unlocked at level 1`);
});

test('points: intentional earns, excess does not', () => {
  const p = pointsForAssessment([{ verdict: 'intentional' }, { verdict: 'excess' }, { verdict: 'unclear' }]);
  assert.equal(p.intentional, 1);
  assert.equal(p.excess, 1);
  assert.ok(p.total > 0);
  // honesty pays: an admitted want still earns "you noticed" points, but less than a considered buy
  const honest = pointsForAssessment([{ verdict: 'excess' }]);
  const considered = pointsForAssessment([{ verdict: 'intentional' }]);
  assert.ok(honest.total > 0 && honest.total < considered.total);
  assert.equal(pointsForAssessment([{ verdict: 'unclear' }]).total, 0);
});

test('placement: bounds, overlap, rugs, surfaces, walls (real shapes)', () => {
  const room = { cols: 6, rows: 5 };
  const placed = [];
  const bed = resolvePlacement(placed, 'set02_fluffy_bed', { pos: [0.5, 1.0] }, room);
  assert.ok(bed.valid);
  placed.push({ uid: 'bed', ...bed.placement });
  assert.equal(resolvePlacement(placed, 'set02_fluffy_bed', { pos: [0.5, 4.5] }, room).valid, false, 'out of bounds');
  assert.equal(resolvePlacement(placed, 'set02_rabbit_chair', { pos: [0.5, 1.5] }, room).valid, false, 'overlap');
  // the chair is 0.63 m wide: it fits right next to the bed now (it needed a whole 1 m cell before)
  assert.ok(resolvePlacement(placed, 'set02_rabbit_chair', { pos: [1.35, 1.5] }, room).valid, 'snug next to the bed');
  assert.ok(resolvePlacement(placed, 'set02_round_rug', { pos: [1, 1] }, room).valid, 'rug under furniture is fine');
  const desk = resolvePlacement(placed, 'set02_desk', { pos: [4, 0.5] }, room);
  placed.push({ uid: 'desk', ...desk.placement });
  const candle = resolvePlacement(placed, 'set02_candle', { pos: [4.3, 0.3] }, room);
  assert.ok(candle.valid);
  assert.equal(candle.placement.layer, 'surface');
  assert.equal(candle.placement.surfaceOf, 'desk');
  assert.equal(resolvePlacement(placed, 'set02_candle', { pos: [0.5, 1] }, room).valid, false, 'no decor on the bed');
  assert.ok(resolvePlacement(placed, 'set01_wavy_frame', { wall: 'back', along: 1.5 }, room).valid);
  assert.equal(resolvePlacement([{ uid: 'f', itemId: 'set01_wavy_frame', layer: 'wall', wall: 'back', along: 1.5 }], 'set01_wavy_frame', { wall: 'back', along: 1.9 }, room).valid, false, 'frames can’t overlap');
});

test('placement: any angle, 25 cm snapping, flush to walls', () => {
  const room = { cols: 6, rows: 5 };
  const r = resolvePlacement([], 'set03_console_table', { pos: [3, 2.5], deg: 30 }, room);
  assert.ok(r.valid);
  assert.equal(r.placement.deg, 30);
  const s = snapPlacement([], 'set02_desk', { pos: [3.13, 0.62], deg: 0 }, room);
  assert.equal(s.pos[0], 3.25, 'on the 25 cm grid');
  const e = extent(itemObb('set02_desk', s.pos, 0));
  assert.ok(Math.abs(e.z0) < 1e-6, 'pulled flush against the back wall');
});

test('placement: chairs tuck into tables and snap to face them', () => {
  const room = { cols: 4, rows: 4 };
  const table = { uid: 't', itemId: 'basic_dining_table', layer: 'floor', pos: [2, 2], deg: 0 };
  // a chair half under the table is fine; one in the middle of it is not
  assert.ok(resolvePlacement([table], 'basic_dining_chair', { pos: [1.4, 2], deg: 90 }, room).valid, 'tucked in');
  assert.equal(resolvePlacement([table], 'basic_dining_chair', { pos: [2, 2], deg: 90 }, room).valid, false, 'not through the table');
  assert.equal(resolvePlacement([table], 'basic_bookshelf', { pos: [1.75, 2], deg: 90 }, room).valid, false, 'only chairs tuck');
  // dropped near the table → snaps into a seat spot facing it
  const s = snapPlacement([table], 'basic_dining_chair', { pos: [1.2, 2.1], deg: 0 }, room);
  assert.equal(s.deg, 90, 'faces the table');
  assert.ok(Math.abs(s.pos[1] - 2) < 0.01 && s.pos[0] > 1.2 && s.pos[0] < 1.6, `tucked at ${s.pos}`);
  assert.ok(seatSpots([table], 'basic_dining_chair').length === 8, 'round table: 8 spots');
});

test('clutter: picks from category pool, avoids furniture, respects caps', () => {
  const ids = pickClutter([{ category: 'clothing' }, { category: 'food' }], 42);
  assert.equal(ids.length, 2);
  ids.forEach((id) => assert.ok(clutterById[id]));
  assert.equal(pickClutter(Array(20).fill({ category: 'other' }), 1).length, 4, 'max per receipt');
  const room = { cols: 6, rows: 5 };
  const placed = [{ uid: 'a', itemId: 'set03_l_couch', layer: 'floor', pos: [1, 3], deg: 0 }];
  for (let seed = 1; seed < 30; seed++) {
    const spot = findClutterSpot(placed, [], {}, seed, room);
    assert.ok(!(spot.x > 0 && spot.x < 2 && spot.z > 2 && spot.z < 4), 'not under the couch');
    assert.ok(spot.x > 0 && spot.x < 6 && spot.z > 0 && spot.z < 5, 'inside the room');
  }
  const moved = relocateCovered(placed, [{ id: 'm', assetId: 'soda_can', spot: { x: 0.5, z: 2.5, rotY: 0 } }], {}, room);
  assert.notDeepEqual(moved[0].spot, { x: 0.5, z: 2.5, rotY: 0 });
  assert.equal(conditionFor(0).id, 'tidy');
});

test('cleaning cost: discount for whole room', () => {
  const pieces = [{ assetId: 'soda_can' }, { assetId: 'fast_food_pile' }];
  assert.ok(cleaningCost(pieces, { all: true }) < cleaningCost(pieces));
});

test('receipts: privacy scrub and stable fingerprint', () => {
  assert.equal(scrubSensitive('VISA 4111 1111 1111 1111'), 'VISA ••••');
  const a = normalizeReceipt({ store: 'Shop', date: '2026-12-01', total: 10, items: [{ name: 'Tea', price: 10, quantity: 1, category: 'groceries' }] });
  const b = normalizeReceipt({ store: 'SHOP!', date: '2026-12-01', total: 10, items: [{ name: 'tea', price: 10, quantity: 1, category: 'bogus' }] });
  assert.equal(receiptFingerprint(a), receiptFingerprint(b));
  assert.equal(b.items[0].category, 'other');
});

test('demo assessment: reasons drive verdicts, vague answers get a question', async () => {
  const r = await demoAssess({
    purchase: { items: [
      { id: '1', name: 'Shoes', category: 'clothing', reflection: 'I needed to replace my old shoes because they were broken.' },
      { id: '2', name: 'Sweater', category: 'clothing', reflection: 'It was on sale, even though I already have several similar ones.' },
      { id: '3', name: 'Mug', category: 'household', reflection: 'idk' },
      { id: '4', name: 'Bag', category: 'clothing', reflection: 'I bought this because I was stressed.' },
    ] },
    history: [],
  });
  assert.deepEqual(r.items.map((i) => i.verdict), ['intentional', 'excess', 'unclear', 'excess']);
  assert.ok(r.items[2].followUpQuestion);
});

// ── money: always CAD, always two decimals ──
import { moneyText, parseMoney, formatMoney as fmtMoney, normalizeReceipt as normReceipt } from '../src/game/logic/receipts.js';
test('prices show two decimals and read whatever you type', () => {
  assert.equal(moneyText(13), '13.00');
  assert.equal(moneyText(13.5), '13.50');
  assert.equal(moneyText(0), '');
  assert.equal(parseMoney('$13'), 13);
  assert.equal(parseMoney('1,299.999'), 1300);
  assert.equal(parseMoney(''), 0);
  assert.equal(fmtMoney(13), '$13.00');
});
test('every receipt is in Canadian dollars', () => {
  assert.equal(normReceipt({ currency: 'USD', items: [{ name: 'Tea', price: 4 }] }).currency, 'CAD');
  assert.equal(normReceipt({}).currency, 'CAD');
});

// ── judged by THEIR values ──
test('demo rules: the same reason reads differently depending on what matters to you', async () => {
  const card = { id: 'c', name: 'Pokémon card pack', category: 'hobbies', reflection: 'I want to finish my set' };
  const plain = await demoAssess({ purchase: { items: [{ ...card, reflection: 'I wanted it' }] }, history: [] });
  const collector = await demoAssess({ purchase: { items: [card] }, history: [], profile: { values: ['Collecting things I love'], workingOn: [], notes: [] } });
  assert.equal(collector.items[0].verdict, 'intentional');
  assert.notEqual(plain.items[0].verdict, 'intentional');
});
test('demo rules: a remembered correction is taken into account', async () => {
  const item = { id: 't', name: 'Linen top', category: 'clothing', reflection: 'it was on sale' };
  const before = await demoAssess({ purchase: { items: [item] }, history: [] });
  const after = await demoAssess({ purchase: { items: [item] }, history: [], profile: { values: [], workingOn: [], notes: [{ item: 'Linen top', category: 'clothing', said: 'I needed it for work, my old ones were worn out and ripped' }] } });
  assert.equal(before.items[0].verdict, 'excess');
  assert.equal(after.items[0].verdict, 'intentional');
});
test('demo rules: values in your own words count too', async () => {
  const r = await demoAssess({ purchase: { items: [{ id: 'p', name: 'Pokémon tin', category: 'hobbies', reflection: 'for my binder' }] }, history: [], profile: { values: ['My Pokémon collection is my happy place'], workingOn: [], notes: [] } });
  assert.equal(r.items[0].verdict, 'intentional');
});

// ── music: Spotify links ─────────────────────────────────
import { spotifyUri } from '../src/audio/spotifyLink.js';
test('spotifyUri understands share links and URIs', () => {
  assert.equal(spotifyUri('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc'), 'spotify:playlist:37i9dQZF1DXcBWIGoYBM5M');
  assert.equal(spotifyUri('https://open.spotify.com/intl-fr/album/4aawyAB9vmqN3uQ7FjRGTy'), 'spotify:album:4aawyAB9vmqN3uQ7FjRGTy');
  assert.equal(spotifyUri('spotify:track:11dFghVXANMlKmJXsNCbNl'), 'spotify:track:11dFghVXANMlKmJXsNCbNl');
  assert.equal(spotifyUri('https://youtube.com/watch?v=x'), null);
  assert.equal(spotifyUri(''), null);
});
