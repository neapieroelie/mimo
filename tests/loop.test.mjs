import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeStuff, sortOutcome, moveInLeft, nextDelay, pickOffer, readyWishes, offerById } from '../src/game/logic/loop.js';
import { MOVE_IN_STUFF, OFFERS, TRICKS, SORT_ACTIONS, TEMPT_PACE } from '../src/config/loop.js';
import { clutterById } from '../src/config/assets.js';

test('move-in stuff and offers are well formed', () => {
  for (const k of MOVE_IN_STUFF) {
    assert.ok(clutterById[k.asset], `${k.id}: unknown clutter model ${k.asset}`);
    assert.ok(k.actions.length >= 2 && k.actions.every((a) => SORT_ACTIONS[a]), `${k.id}: bad actions`);
    if (k.actions.includes('sell')) assert.ok(k.sell > 0, `${k.id}: sellable but worth $0`);
  }
  for (const o of OFFERS) {
    assert.ok(TRICKS[o.trick], `${o.id}: unknown trick`);
    assert.ok(clutterById[o.asset], `${o.id}: unknown parcel model`);
    assert.ok(o.price > 0 && o.was >= o.price, `${o.id}: price`);
  }
});

test('sorting move-in stuff: points, and money only for selling', () => {
  const shoes = { kind: 'shoe_box', moveIn: true };
  assert.deepEqual(sortOutcome(shoes, 'sell'), { points: SORT_ACTIONS.sell.points, money: 45 });
  assert.deepEqual(sortOutcome(shoes, 'donate'), { points: SORT_ACTIONS.donate.points, money: 0 });
  assert.equal(sortOutcome(shoes, 'fix'), null, 'only offered choices count');
  assert.equal(sortOutcome({ kind: 'nope' }, 'keep'), null);
});

test('parcels you bought: a full refund to return, half to sell, few points', () => {
  const parcel = { kind: 'parcel', offerId: 'cloud_lamp', price: 39 };
  assert.equal(describeStuff(parcel).name, 'Cloud lamp');
  assert.deepEqual(sortOutcome(parcel, 'return'), { points: 3, money: 39 });
  assert.deepEqual(sortOutcome(parcel, 'sell'), { points: 2, money: 20 });
  // buying then donating must not pay better than skipping
  assert.ok(sortOutcome(parcel, 'donate').points < 10);
});

test('move-in progress counts only move-in stuff', () => {
  assert.equal(moveInLeft([{ stuff: { moveIn: true } }, { stuff: { kind: 'parcel' } }, {}]), 1);
});

test('temptation timing follows the pace setting', () => {
  assert.equal(nextDelay('off'), null);
  assert.equal(nextDelay('often', () => 0, true), TEMPT_PACE.often.first);
  const d = nextDelay('sometimes', () => 0.5);
  assert.ok(d >= TEMPT_PACE.sometimes.min && d <= TEMPT_PACE.sometimes.max);
});

test('offers: unseen first, then the longest ago, never one already wished for', () => {
  const log = OFFERS.slice(1).map((o) => ({ offerId: o.id })); // newest first; OFFERS[0] unseen
  assert.equal(pickOffer(log, () => 0).id, OFFERS[0].id);
  const all = OFFERS.map((o) => ({ offerId: o.id })); // OFFERS[last] seen longest ago
  assert.equal(pickOffer(all, () => 0).id, OFFERS[OFFERS.length - 1].id);
  assert.notEqual(pickOffer(all, () => 0, [OFFERS[OFFERS.length - 1].id]).id, OFFERS[OFFERS.length - 1].id);
  assert.ok(offerById.cloud_lamp);
});

test('wishes are ready once their wait is over', () => {
  const w = [{ id: 'a', readyAt: 100 }, { id: 'b', readyAt: 300 }];
  assert.deepEqual(readyWishes(w, 200).map((x) => x.id), ['a']);
});
