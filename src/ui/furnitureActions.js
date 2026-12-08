// Moving, turning and putting away placed furniture: shared by the selection bar,
// clicks / drags on the furniture itself, and the keyboard.
import { useGame } from '../game/store.js';
import { useUI } from './uiStore.js';
import { furnitureById } from '../config/assets.js';
import { resolvePlacement, worldOf, TURN_BIG } from '../game/logic/placement.js';
import { doorwaysFor } from '../game/logic/rooms.js';

const find = (uid) => useGame.getState().placed.find((x) => x.uid === uid);

/** Turn a placed item in place (45° by default). Says why if it doesn't fit. */
export function rotateItem(uid, step = TURN_BIG) {
  const s = useGame.getState();
  const p = find(uid);
  if (!p) return false;
  if (p.layer === 'wall') { useUI.getState().toast('Wall pieces hang straight'); return false; }
  const now = worldOf(p, s.placed);
  const r = resolvePlacement(s.placed, p.itemId, { pos: now.pos, deg: now.deg + step, ignoreUid: p.uid, doorways: doorwaysFor(s.currentRoom) });
  if (!r.valid) { useUI.getState().toast(r.reason ? `Can’t turn it: ${r.reason.toLowerCase()}` : 'No room to turn it here'); return false; }
  s.moveItem(p.uid, r.placement);
  return true;
}

/** Pick a placed item up (it follows the pointer until it's put down). */
export function startMove(uid, extra = {}) {
  const p = find(uid);
  if (!p) return;
  const now = worldOf(p, useGame.getState().placed);
  useUI.getState().startPlacement({
    mode: 'move', uid: p.uid, itemId: p.itemId,
    pos: p.layer === 'wall' ? null : now.pos, deg: now.deg, userDeg: now.deg,
    wall: p.wall || null, along: p.along ?? null, ...extra,
  });
}

/** Put a placed item away (it stays in the catalogue). */
export function putAway(uid) {
  const p = find(uid);
  if (!p) return;
  useGame.getState().removeItem(p.uid);
  useUI.getState().select(null);
  useUI.getState().toast(`${furnitureById[p.itemId].name} put away — it’s still in your Catalogue`);
}

/** Put down whatever is being dragged: keep it if the spot works, otherwise it goes back. */
export function dropDragged() {
  const ui = useUI.getState();
  const p = ui.placement;
  if (!p?.drag) return;
  const g = useGame.getState();
  if (!p.pos && !p.wall) { ui.endPlacement(); return; } // never moved onto anything
  const r = resolvePlacement(g.placed, p.itemId, { pos: p.pos, deg: p.deg, wall: p.wall, along: p.along, ignoreUid: p.uid, doorways: doorwaysFor(g.currentRoom) });
  if (r.valid) {
    g.moveItem(p.uid, r.placement);
    ui.endPlacement();
    ui.select(p.uid);
  } else {
    ui.endPlacement();
    ui.toast(r.reason ? `${r.reason} — put it back` : 'That spot doesn’t work — put it back');
  }
}

// A drag ends with a click on whatever is under the pointer: ignore that one.
let quietUntil = 0;
export const hushClicks = (ms = 350) => { quietUntil = performance.now() + ms; };
export const clicksHushed = () => performance.now() < quietUntil;
