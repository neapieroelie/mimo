// XP rules from the professor-feedback rework (Dec 2026): one XP number, cleaning resets you
// to the start of your level, pages and goals earn a little XP. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';

// zustand's persist wants localStorage
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

const { useGame, toOneRoom } = await import('../src/game/store.js');
const { levelInfo } = await import('../src/game/logic/progression.js');
const { XP_RULES, LEVELS } = await import('../src/config/progression.js');

const fresh = (patch = {}) => useGame.setState({ lifetimePoints: 0, xpLog: [], clutter: [], journalPages: [], profile: { ...useGame.getState().profile, goals: [] }, ...patch });
const mess = [{ id: 'c1', assetId: 'soda_can', spot: { x: 1, z: 1, rotY: 0 }, sourcePurchaseId: 'p1' }];

test('cleaning costs this level\'s XP and never drops a level', () => {
  const l3 = LEVELS.find((l) => l.level === 3).threshold;
  fresh({ lifetimePoints: l3 + 12, clutter: mess });
  const r = useGame.getState().cleanRoom();
  assert.equal(r.ok, true);
  assert.equal(r.cost, 12);
  assert.equal(useGame.getState().lifetimePoints, l3);
  assert.equal(levelInfo(useGame.getState().lifetimePoints).level, 3);
  assert.equal(useGame.getState().clutter.length, 0);
  assert.equal(useGame.getState().xpLog[0].amount, -12);
});

test('cleaning a clean room does nothing', () => {
  fresh({ lifetimePoints: 30 });
  assert.equal(useGame.getState().cleanRoom().ok, false);
  assert.equal(useGame.getState().lifetimePoints, 30);
});

test('the first journal page each day earns XP, later ones do not', () => {
  fresh();
  useGame.getState().savePage({ text: 'Felt good skipping the mall today.' });
  useGame.getState().savePage({ text: 'A second page.' });
  assert.equal(useGame.getState().lifetimePoints, XP_RULES.journalPage);
});

test('goals earn XP up to the daily cap', () => {
  fresh();
  const got = [1, 2, 3, 4].map((n) => useGame.getState().addGoal(`Goal ${n}`).xp);
  assert.deepEqual(got, [1, 2, 3, 4].map((n) => (n <= XP_RULES.goalsPerDay ? XP_RULES.goal : 0)));
  assert.equal(useGame.getState().lifetimePoints, XP_RULES.goal * XP_RULES.goalsPerDay);
  assert.equal(useGame.getState().profile.goals.length, 4);
});

test('v7 migration keeps the bedroom and drops the old money and rooms', () => {
  const old = {
    lifetimePoints: 90, availablePoints: 40, jar: 3, chores: [{ id: 'x' }], moveIn: { done: true },
    currentRoom: 'bathroom',
    placed: [{ uid: 'b1', itemId: 'basic_toilet' }],
    clutter: [],
    roomData: { bedroom: { placed: [{ uid: 'a1', itemId: 'basic_nightstand' }], clutter: [{ id: 'k', sourcePurchaseId: 'p1' }, { id: 'm', sourcePurchaseId: 'move-in' }, { id: 's', stuff: true }] } },
    purchases: [{ id: 'p1' }],
    profile: { matters: ['x'] },
  };
  const s = toOneRoom(old);
  assert.equal(s.currentRoom, 'bedroom');
  assert.deepEqual(s.placed.map((p) => p.itemId), ['basic_nightstand']);
  assert.deepEqual(s.clutter.map((c) => c.id), ['k']);
  assert.deepEqual(s.roomData, {});
  for (const k of ['availablePoints', 'jar', 'chores', 'moveIn']) assert.ok(!(k in s), k);
  assert.equal(s.lifetimePoints, 90);
  assert.deepEqual(s.profile.goals, []);
  assert.equal(s.tutorial, 'done', 'players who already logged receipts skip the tutorial');
  assert.equal(toOneRoom({ ...old, purchases: [] }).tutorial, 0);
});
