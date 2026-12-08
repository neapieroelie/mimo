import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INTERACTIONS, actionLabel, interactionFor } from '../src/config/interactions.js';
import { furnitureById } from '../src/config/assets.js';
import { itemShape } from '../src/game/logic/shapes.js';

const FX = ['tv', 'light', 'music', 'shower', 'stove', 'bath', 'tap', 'flush', 'boop', 'steam', 'spin'];

test('every interaction belongs to a real catalogue item', () => {
  for (const id of Object.keys(INTERACTIONS)) assert.ok(furnitureById[id], `${id} is not in the catalogue`);
});

test('interactions are complete for their kind', () => {
  for (const [id, d] of Object.entries(INTERACTIONS)) {
    assert.ok(['bounce', 'sit', 'toggle', 'pulse'].includes(d.kind), `${id}: kind`);
    if (d.kind === 'toggle') assert.equal(d.label.length, 2, `${id}: needs on + off labels`);
    else assert.equal(typeof d.label, 'string', `${id}: label`);
    if (d.kind === 'toggle' || d.kind === 'pulse') assert.ok(FX.includes(d.fx), `${id}: unknown fx ${d.fx}`);
    if (d.fx === 'light') assert.ok(furnitureById[id].light, `${id}: a lamp needs a light in assets.js`);
  }
});

test('seats and bounce spots sit on the item, below its top', () => {
  for (const [id, d] of Object.entries(INTERACTIONS)) {
    if (d.kind !== 'sit' && d.kind !== 'bounce') continue;
    const s = itemShape(id);
    const spots = d.kind === 'sit' ? d.seats : [d.spot];
    for (const [x, z] of spots) {
      assert.ok(Math.abs(x - s.ox) <= s.w / 2 && Math.abs(z - s.oz) <= s.d / 2, `${id}: spot [${x}, ${z}] is off the item`);
    }
    assert.ok(d.top > 0.2 && d.top < s.h, `${id}: top ${d.top} vs height ${s.h}`);
  }
});

test('the button says what will happen next', () => {
  const tv = interactionFor('set03_tv');
  assert.equal(actionLabel(tv, false), 'Watch TV');
  assert.equal(actionLabel(tv, true), 'Turn off the TV');
  assert.equal(actionLabel(interactionFor('set02_fluffy_bed'), false), 'Jump on the bed');
  assert.equal(interactionFor('set02_desk'), null);
});

// ── one of each ─────────────────────────────────────────
import { copiesOwned, copiesLeft, whereIs, withinOwnership } from '../src/game/logic/ownership.js';

test('you own one of each piece, or as many as a room comes with', () => {
  assert.equal(copiesOwned('set02_desk'), 1);
  assert.equal(copiesOwned('basic_dining_chair'), 3);
  assert.equal(copiesOwned('basic_bookshelf'), 2);
});

test('a placed piece can’t come out of the catalogue again, in any room', () => {
  const where = whereIs({ bedroom: [{ uid: 'a', itemId: 'set02_desk' }], kitchen: [{ uid: 'b', itemId: 'basic_dining_chair' }] });
  assert.equal(copiesLeft('set02_desk', where), 0);
  assert.equal(copiesLeft('basic_dining_chair', where), 2);
  assert.equal(copiesLeft('set03_tv', where), 1);
});

test('a room doesn’t bring back basics you already put elsewhere', () => {
  const where = whereIs({ bedroom: [{ uid: 'a', itemId: 'basic_bathtub' }, { uid: 'b', itemId: 'basic_dining_chair' }] });
  const layout = [{ itemId: 'basic_bathtub' }, { itemId: 'basic_toilet' }, { itemId: 'basic_dining_chair' }, { itemId: 'basic_dining_chair' }, { itemId: 'basic_dining_chair' }];
  assert.deepEqual(withinOwnership(layout, where).map((l) => l.itemId), ['basic_toilet', 'basic_dining_chair', 'basic_dining_chair']);
});
