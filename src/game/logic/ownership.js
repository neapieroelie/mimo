// You own one of each piece of furniture. A piece is either placed somewhere in
// the house or waiting in the catalogue, never both, and never twice.
// Exception: a room's basics can come in sets (three dining chairs, two
// bookshelves), so you own as many as its starting layout has.
import { ROOMS, START_ROOM } from '../../config/rooms.js';
import { STARTING_ROOM } from '../../config/progression.js';

const allowed = new Map();
for (const r of ROOMS) {
  const layout = [...(r.id === START_ROOM ? STARTING_ROOM : []), ...(r.basics || [])];
  const counts = {};
  layout.forEach((s) => { counts[s.itemId] = (counts[s.itemId] || 0) + 1; });
  Object.entries(counts).forEach(([id, n]) => allowed.set(id, Math.max(allowed.get(id) || 1, n)));
}

/** How many of this item you own (usually 1). */
export const copiesOwned = (itemId) => allowed.get(itemId) || 1;

/**
 * Where your furniture is: itemId → [{ roomId, uid }] across the whole house.
 * `rooms` = { roomId: placed[] } (the current room's list plus the saved others).
 */
export function whereIs(rooms) {
  const out = {};
  for (const [roomId, placed] of Object.entries(rooms)) {
    for (const p of placed || []) (out[p.itemId] ||= []).push({ roomId, uid: p.uid });
  }
  return out;
}

/** How many more of this item can still come out of the catalogue. */
export function copiesLeft(itemId, where) {
  return Math.max(0, copiesOwned(itemId) - (where[itemId]?.length || 0));
}

/**
 * Drop pieces from a layout that you've already used up elsewhere
 * (e.g. the bathtub you put in the bedroom doesn't appear again in the bathroom).
 */
export function withinOwnership(layout, where) {
  const used = Object.fromEntries(Object.entries(where).map(([id, list]) => [id, list.length]));
  return layout.filter((s) => {
    const n = used[s.itemId] || 0;
    if (n >= copiesOwned(s.itemId)) return false;
    used[s.itemId] = n + 1;
    return true;
  });
}
