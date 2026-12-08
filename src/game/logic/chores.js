// Rules for to-dos. Pure functions (tested in tests/chores.test.mjs).
import { CHORES, CHORE_RULES } from '../../config/chores.js';

export const choreById = Object.fromEntries(CHORES.map((c) => [c.id, c]));

/**
 * Chores you can do with what's in your home.
 * homes: { roomId: [itemId, …] } for the rooms you can get into.
 * Returns [{ id, room }] (room = where it's done; null for the capybara, who's always with you).
 */
export function availableChores(homes) {
  const out = [];
  for (const c of CHORES) {
    if (c.items === 'pet') { out.push({ id: c.id, room: null }); continue; }
    const room = Object.keys(homes).find((r) => homes[r].some((id) => c.items.includes(id)));
    if (room) out.push({ id: c.id, room });
  }
  return out;
}

/**
 * A fresh list: at most one capybara chore, at least one in the room you're in when
 * possible, and not the same as last time if there's enough to choose from.
 */
export function pickChores(available, { n = CHORE_RULES.perList, rand = Math.random, last = [], here = null } = {}) {
  const shuffled = [...available].map((a) => ({ a, k: rand() })).sort((x, y) => x.k - y.k).map((x) => x.a);
  const fresh = shuffled.filter((a) => !last.includes(a.id));
  const pool = fresh.length >= n ? fresh : [...fresh, ...shuffled.filter((a) => last.includes(a.id))];
  const picked = [];
  const isPet = (a) => choreById[a.id]?.items === 'pet';
  const local = pool.find((a) => a.room === here);
  if (local) picked.push(local);
  for (const a of pool) {
    if (picked.length >= n) break;
    if (picked.includes(a)) continue;
    if (isPet(a) && picked.some(isPet)) continue;
    picked.push(a);
  }
  return picked.map((a) => ({ id: a.id, room: a.room, done: false }));
}

/** Does using an item finish a 'use' chore? (toggles count when switched on) */
export function choreForUse(list, itemId, on = true) {
  return list.find((t) => {
    const c = choreById[t.id];
    return !t.done && c?.how === 'use' && Array.isArray(c.items) && c.items.includes(itemId) && on !== false;
  }) || null;
}

/** The chore-only action for an item, if one of today's to-dos is done there. */
export function verbChoreFor(list, itemId) {
  return list.find((t) => {
    const c = choreById[t.id];
    return !t.done && c?.how === 'verb' && Array.isArray(c.items) && c.items.includes(itemId);
  }) || null;
}

/** Where a to-do stands: 'done' | 'forgot' | 'soon' | 'ok', and play-seconds left. */
export function dueState(t, clock, soonSec = CHORE_RULES.soonSec) {
  if (t.done) return { state: 'done', left: 0 };
  if (t.forgot) return { state: 'forgot', left: 0 };
  const left = Math.max(0, Math.ceil((t.due ?? Infinity) - clock));
  return { state: left <= soonSec ? 'soon' : 'ok', left };
}

/** To-dos whose time just ran out. */
export const overdue = (list, clock) => list.filter((t) => !t.done && !t.forgot && t.due != null && clock >= t.due);

/** Every to-do is done or forgotten: time for a break and a new list. */
export const listFinished = (list) => list.length > 0 && list.every((t) => t.done || t.forgot);

/** Is the capybara sad (a capybara chore was forgotten and still not done)? */
export const capySad = (list = []) => list.some((t) => t.forgot && !t.done && choreById[t.id]?.forgot?.capy);
/** Are the plants wilting? */
export const plantsWilting = (list = []) => list.some((t) => t.forgot && !t.done && choreById[t.id]?.forgot?.wilt);
