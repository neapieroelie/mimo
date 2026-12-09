// To-dos: three little chores at a time (feed the capybara, make the bed, wash the
// dishes…). Click one and your character goes and does it; or do it yourself in the room.
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Check } from 'lucide-react';
import { useGame, roomLayoutFor } from '../game/store.js';
import { useUI } from './uiStore.js';
import { ROOMS, roomById } from '../config/rooms.js';
import { CHORE_RULES } from '../config/chores.js';
import { availableChores, pickChores, choreById } from '../game/logic/chores.js';
import { isRoomUnlocked } from '../game/logic/rooms.js';
import { levelForPoints } from '../game/logic/progression.js';
import { interact, doChoreAt, petCapybara, isOn, itemToWorld } from '../scene/interact.js';
import { interactionFor } from '../config/interactions.js';
import { headTo } from '../scene/travel.js';
import { actor } from '../scene/actorState.js';

/** What's in each room you can get into: { roomId: [itemId, …] } */
function homes() {
  const level = levelForPoints(useGame.getState().lifetimePoints);
  const out = {};
  for (const r of ROOMS) if (isRoomUnlocked(r.id, level)) out[r.id] = roomLayoutFor(r.id).map((p) => p.itemId);
  return out;
}

export function newChoreList() {
  const g = useGame.getState();
  const last = (g.chores?.list || []).map((t) => t.id);
  const list = pickChores(availableChores(homes()), { last, here: g.currentRoom });
  g.setChores(list);
}

/** Go and do a to-do. */
export function doChore(t) {
  const c = choreById[t.id];
  if (!c || t.done) return;
  if (c.items === 'pet') { petCapybara(t.id); return; }
  const g = useGame.getState();
  const here = g.placed.filter((p) => c.items.includes(p.itemId));
  if (!here.length) {
    const room = Object.entries(homes()).find(([, ids]) => ids.some((id) => c.items.includes(id)))?.[0];
    if (!room) { useUI.getState().toast('You don’t have what you need for that one'); return; }
    if (headTo(room)) useUI.getState().toast(`That’s in the ${roomById[room]?.name.toLowerCase() || 'other room'}. Heading there…`);
    return;
  }
  const dist = (p) => { const w = itemToWorld(p, g.placed, [0, 0, 0]); return Math.hypot(w[0] - actor.pos[0], w[2] - actor.pos[1]); };
  const near = here.sort((a, b) => dist(a) - dist(b))[0];
  const def = interactionFor(near.itemId);
  // 'use' chores do the item's own thing, unless it's already on (then just tick it off there)
  if (c.how === 'use' && def && !(def.kind === 'toggle' && isOn(near.uid, near.itemId))) interact(near.uid);
  else doChoreAt(near.uid, t.id);
}

export function ToDo() {
  const status = useGame((s) => s.moveIn?.status);
  const list = useGame((s) => s.chores?.list || []);
  const room = useGame((s) => s.currentRoom);
  const hidden = useUI((s) => !!(s.menu || s.panel));
  const [open, setOpen] = useState(true);
  const [breakLeft, setBreakLeft] = useState(null);
  const left = useRef(null);

  // a list when there isn't one; after finishing, a short break, then a new one
  useEffect(() => {
    const id = setInterval(() => {
      const g = useGame.getState();
      const ui = useUI.getState();
      if (g.moveIn?.status === 'todo') return;
      const l = g.chores?.list || [];
      if (!l.length) { newChoreList(); return; }
      if (!l.every((t) => t.done)) { left.current = null; setBreakLeft(null); return; }
      if (ui.menu || ui.panel || document.hidden) return;
      if (left.current == null) left.current = CHORE_RULES.breakSec;
      left.current -= 1;
      setBreakLeft(left.current);
      if (left.current <= 0) { left.current = null; setBreakLeft(null); newChoreList(); }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  if (status === 'todo' || hidden || !list.length) return null;
  const done = list.filter((t) => t.done).length;
  const all = done === list.length;
  return (
    <section className={`todo ${open ? '' : 'closed'}`} aria-label="To-do">
      <button className="todo-head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span>To-do</span>
        <span className="todo-count">{done}/{list.length}</span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>
      {open && (
        <ul>
          {list.map((t) => {
            const c = choreById[t.id];
            if (!c) return null;
            const away = t.room && t.room !== room;
            return (
              <li key={t.id}>
                <button className={`todo-row ${t.done ? 'done' : ''}`} onClick={() => doChore(t)} disabled={t.done} title={t.done ? 'Done' : 'Go and do it'}>
                  <span className="todo-box" aria-hidden>{t.done ? <Check size={13} strokeWidth={3} /> : c.emoji}</span>
                  <span className="todo-label">{c.label}{away && !t.done && <i> · {roomById[t.room]?.name}</i>}</span>
                </button>
              </li>
            );
          })}
          {all && <li className="todo-break">All done ✨ {breakLeft != null && breakLeft > 0 ? `New to-dos in ${Math.floor(breakLeft / 60)}:${String(breakLeft % 60).padStart(2, '0')}` : 'New ones soon'}</li>}
        </ul>
      )}
    </section>
  );
}
