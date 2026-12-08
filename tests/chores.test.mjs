import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableChores, pickChores, choreForUse, verbChoreFor, choreById } from '../src/game/logic/chores.js';
import { CHORES } from '../src/config/chores.js';
import { furnitureById as assetById } from '../src/config/assets.js';
import { INTERACTIONS } from '../src/config/interactions.js';

test('every chore points at real things', () => {
  for (const c of CHORES) {
    if (c.items === 'pet') continue;
    assert.ok(c.items.every((id) => assetById[id]), `${c.id}: unknown item`);
    if (c.how === 'use') assert.ok(c.items.every((id) => INTERACTIONS[id]), `${c.id}: 'use' needs items with their own action`);
    else assert.ok(c.verb, `${c.id}: needs a verb`);
  }
});

const bedroom = { bedroom: ['set02_fluffy_bed', 'set02_desk', 'set02_potted_plant', 'set03_record_player', 'basic_wardrobe'] };

test('only chores you can do at home are offered', () => {
  const ids = availableChores(bedroom).map((a) => a.id);
  assert.ok(ids.includes('make_bed') && ids.includes('feed_capy'));
  assert.ok(!ids.includes('wash_dishes'), 'no kitchen yet');
  const withKitchen = availableChores({ ...bedroom, kitchen: ['basic_kitchen_sink'] });
  assert.equal(withKitchen.find((a) => a.id === 'wash_dishes').room, 'kitchen');
});

test('a list: three, one capybara chore at most, something here, fresh when possible', () => {
  const avail = availableChores(bedroom);
  for (let i = 0; i < 30; i++) {
    const r = (() => { let x = i * 9301 + 49297; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); })();
    const list = pickChores(avail, { rand: r, here: 'bedroom' });
    assert.equal(list.length, 3);
    assert.ok(list.filter((t) => choreById[t.id].items === 'pet').length <= 1);
    assert.ok(list.some((t) => t.room === 'bedroom'));
    assert.equal(new Set(list.map((t) => t.id)).size, 3);
  }
  const first = pickChores(avail, { rand: () => 0.3, here: 'bedroom' });
  const next = pickChores(avail, { rand: () => 0.3, here: 'bedroom', last: first.map((t) => t.id) });
  assert.ok(next.every((t) => !first.some((f) => f.id === t.id)), 'a new list avoids the last one');
});

test('using an item ticks off the matching to-do (toggles only when switched on)', () => {
  const list = [{ id: 'play_record', done: false }, { id: 'make_bed', done: false }];
  assert.equal(choreForUse(list, 'set03_record_player', true).id, 'play_record');
  assert.equal(choreForUse(list, 'set03_record_player', false), null);
  assert.equal(choreForUse(list, 'set02_fluffy_bed'), null, 'making the bed is its own action');
  assert.equal(verbChoreFor(list, 'set02_fluffy_bed').id, 'make_bed');
});

import { dueState, overdue, listFinished, capySad, plantsWilting } from '../src/game/logic/chores.js';
import { CHORE_RULES } from '../src/config/chores.js';
import { clutterById } from '../src/config/assets.js';

test('every chore has a consequence, and its mess is a real model', () => {
  for (const c of CHORES) {
    assert.ok(c.forgot?.line, `${c.id}: needs a forgot line`);
    if (c.forgot.mess) assert.ok(clutterById[c.forgot.mess], `${c.id}: unknown mess ${c.forgot.mess}`);
  }
});

test('to-do timing: ok → soon → forgotten; done and forgotten finish a list', () => {
  const t = { id: 'make_bed', due: 100 };
  assert.equal(dueState(t, 10).state, 'ok');
  assert.equal(dueState(t, 100 - CHORE_RULES.soonSec).state, 'soon');
  assert.equal(dueState(t, 98).left, 2);
  assert.deepEqual(overdue([t, { id: 'shower', due: 200 }], 100).map((x) => x.id), ['make_bed']);
  assert.deepEqual(overdue([{ ...t, done: true }], 150), []);
  assert.equal(dueState({ ...t, forgot: true }, 150).state, 'forgot');
  assert.ok(!listFinished([{ done: true }, { forgot: false }]));
  assert.ok(listFinished([{ done: true }, { forgot: true }]));
});

test('a forgotten capybara is sad and a forgotten plant wilts, until done late', () => {
  assert.ok(capySad([{ id: 'feed_capy', forgot: true }]));
  assert.ok(!capySad([{ id: 'feed_capy', forgot: true, done: true }]));
  assert.ok(!capySad([{ id: 'make_bed', forgot: true }]));
  assert.ok(plantsWilting([{ id: 'water_plant', forgot: true }]));
});
