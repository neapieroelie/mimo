// Rules for the everyday game (move-in day + temptations). Pure functions.
import { MOVE_IN_STUFF, SORT_ACTIONS, OFFERS, TEMPT_PACE, RESALE } from '../../config/loop.js';

export const stuffById = Object.fromEntries(MOVE_IN_STUFF.map((s) => [s.id, s]));
export const offerById = Object.fromEntries(OFFERS.map((o) => [o.id, o]));

/** Points a parcel you bought earns when you sort it (small: buying-then-donating shouldn't pay). */
const PARCEL_POINTS = { keep: 2, return: 3, donate: 2, sell: 2 };

/** What you see when you pick up a sortable thing: name, story, picture, choices. */
export function describeStuff(stuff) {
  if (!stuff) return null;
  if (stuff.kind === 'parcel') {
    const o = offerById[stuff.offerId];
    if (!o) return null;
    return {
      name: o.name,
      emoji: o.emoji,
      story: `You ordered it from ${o.shop} for $${stuff.price}. It just arrived.`,
      fact: stuff.wished ? 'You waited before buying it' : 'Bought on the spot',
      actions: ['keep', 'return', 'donate', 'sell'],
      worth: { sell: Math.round(stuff.price * RESALE.sell), return: Math.round(stuff.price * RESALE.return) },
    };
  }
  const k = stuffById[stuff.kind];
  if (!k) return null;
  return { name: k.name, emoji: k.emoji, story: k.story, fact: k.fact, actions: k.actions, worth: { sell: k.sell } };
}

/** The result of a choice: points earned, money back into the jar. */
export function sortOutcome(stuff, action) {
  const d = describeStuff(stuff);
  if (!d || !d.actions.includes(action)) return null;
  const points = stuff.kind === 'parcel' ? PARCEL_POINTS[action] ?? 0 : SORT_ACTIONS[action]?.points ?? 0;
  const money = action === 'sell' || action === 'return' ? d.worth[action] || 0 : 0;
  return { points, money };
}

/** Things still waiting to be sorted on move-in day. */
export const moveInLeft = (clutter) => clutter.filter((c) => c.stuff?.moveIn).length;

/** Seconds until the next temptation (null when they're switched off). */
export function nextDelay(pace, rand = Math.random, first = false) {
  const p = TEMPT_PACE[pace];
  if (!p) return null;
  return first ? p.first : p.min + rand() * (p.max - p.min);
}

/** A temptation you haven't seen lately: unseen ones first, otherwise the longest ago. */
export function pickOffer(log = [], rand = Math.random, exclude = []) {
  const lastSeen = {};
  log.forEach((e, i) => { if (lastSeen[e.offerId] == null) lastSeen[e.offerId] = i; }); // log is newest-first
  const pool = OFFERS.filter((o) => !exclude.includes(o.id));
  const unseen = pool.filter((o) => lastSeen[o.id] == null);
  if (unseen.length) return unseen[Math.floor(rand() * unseen.length)];
  return [...pool].sort((a, b) => lastSeen[b.id] - lastSeen[a.id])[0] || OFFERS[0];
}

/** Wishes whose wait is over. */
export const readyWishes = (wishlist = [], now = Date.now()) => wishlist.filter((w) => w.readyAt <= now);
