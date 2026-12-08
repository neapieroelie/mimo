// Ticking off to-dos (called from the room: using items, chore actions, the capybara).
import { useGame } from './store.js';
import { useUI } from '../ui/uiStore.js';
import { choreById, choreForUse } from './logic/chores.js';
import { CHORE_RULES } from '../config/chores.js';
import { sfx } from '../audio/engine.js';

/** Tick off a to-do: sound, a toast, points (and the level-up, if any). */
export function finishChore(id) {
  const r = useGame.getState().completeChore(id);
  if (!r) return;
  const c = choreById[id];
  sfx('tick');
  const ui = useUI.getState();
  ui.toast(r.late
    ? `${c.emoji} ${c.label} ✓ · Better late than never · +${CHORE_RULES.latePoints}`
    : r.allDone
      ? `${c.emoji} ${c.label} ✓ · All done on time! +${CHORE_RULES.points} and +${CHORE_RULES.allDoneBonus} bonus`
      : `${c.emoji} ${c.label} ✓ · +${CHORE_RULES.points}`, 3000);
  if (r.levels?.length) ui.queueLevelUps(r.levels);
}

/** You used an item (turned it on, watered it…): does that finish a to-do? */
export function usedItem(itemId, on = true) {
  const t = choreForUse(useGame.getState().chores?.list || [], itemId, on);
  if (t) setTimeout(() => finishChore(t.id), 500);
}

/** Is a to-do waiting to be done (for the hungry capybara, the dirty dishes…)? */
export const choreOpen = (s, id) => !!s.chores?.list?.some((t) => t.id === id && !t.done);

/** Show what happened when a to-do ran out of time. */
export function announceForgotten(results) {
  if (!results?.length) return;
  const ui = useUI.getState();
  sfx('uhoh');
  const r = results[0];
  const c = choreById[r.id];
  const bits = [r.points ? `−${r.points} points` : null, r.spend ? `−$${r.spend} spent` : null, r.mess ? 'mess left behind' : null].filter(Boolean).join(' · ');
  ui.toast(`😟 Forgot: ${c.label.toLowerCase()}. ${r.line}${bits ? ` ${bits}` : ''}`, 5200);
  return results.some((x) => x.tempt);
}
