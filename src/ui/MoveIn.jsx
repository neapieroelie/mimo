// Move-in day: the first thing a new player does is sort the stuff they moved in
// with. Also the card for sorting anything (including parcels you bought later).
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useUI } from './uiStore.js';
import { useGame } from '../game/store.js';
import { describeStuff, moveInLeft } from '../game/logic/loop.js';
import { SORT_ACTIONS, MOVE_IN_STUFF, MOVE_IN_BONUS, WISHLIST_WAIT_SEC } from '../config/loop.js';
import { sfx } from '../audio/engine.js';

const SOUND = { keep: 'pop', donate: 'hug', sell: 'coin', return: 'coin', fix: 'chime', recycle: 'whoosh' };
const DONE = { keep: 'Kept', donate: 'Donated', sell: 'Sold', return: 'Returned', fix: 'Fixed', recycle: 'Recycled' };

/**
 * Onboarding: four tiny slides (a picture, a few words) before move-in day starts.
 * Shown once for a new game; "Replay the intro" in Help shows it again.
 */
const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
const SLIDES = [
  {
    art: <div className="ob-art ob-photo"><img src="/onboarding/cozy.jpg" alt="Your character and the capybara in a cozy bedroom" /></div>,
    title: 'Welcome to Mimo',
    text: 'A cozy game about buying less and loving what you have.',
  },
  {
    art: touch
      ? <div className="ob-art"><span className="ob-big">👆</span></div>
      : <div className="ob-art ob-keys"><span className="ob-keycaps"><kbd>W</kbd><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></span><span className="ob-plus">+</span><span className="ob-big">🖱️</span></div>,
    title: touch ? 'Tap to move' : 'Walk and click',
    text: touch ? 'Tap the floor to walk. Tap things to use them.' : 'Walk with WASD or the arrows. Click things to use them.',
  },
  {
    art: (
      <div className="ob-art ob-photo ob-compare">
        <img src="/onboarding/tidy-messy.jpg" alt="The same room tidy, and then messy" />
        <span className="ob-tag l">Looked after 😊</span><span className="ob-tag r">Forgotten 😟</span>
      </div>
    ),
    title: 'Your room shows your habits',
    text: 'Sort your stuff, do your to-dos, skip the sales. Forget, or buy too much, and it gets messy.',
  },
  {
    art: <div className="ob-art"><span className="ob-big">🧾</span><span className="ob-arrow">→</span><span className="ob-big">📓</span></div>,
    title: 'Bring real life in',
    text: 'Log your real receipts in the journal. Mimo helps you see if they were worth it.',
  },
];

export function Onboarding() {
  const firstTime = useGame((s) => s.moveIn?.status === 'todo' && !s.moveIn.introSeen);
  const replay = useUI((s) => s.onboarding);
  const menu = useUI((s) => s.menu);
  const [i, setI] = useState(0);
  const show = (firstTime || replay) && !menu;
  const last = i === SLIDES.length - 1;
  const finish = () => {
    sfx('pop');
    if (firstTime) useGame.getState().seeMoveInIntro();
    useUI.getState().setOnboarding(false);
    setI(0);
  };
  const next = () => { sfx('click'); if (last) finish(); else setI(i + 1); };
  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); next(); }
      else if (e.key === 'ArrowLeft' && i > 0) { e.stopPropagation(); setI(i - 1); }
      else if (e.key === 'Escape') { e.stopPropagation(); finish(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null;
  const slide = SLIDES[i];
  return (
    <div className="loop-layer" role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <div className="loop-card ob-card" key={i}>
        {slide.art}
        <h2 id="ob-title">{slide.title}</h2>
        <p>{slide.text}</p>
        <div className="ob-dots" aria-label={`Step ${i + 1} of ${SLIDES.length}`}>
          {SLIDES.map((_, k) => <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Step ${k + 1}`} />)}
        </div>
        <button className="btn btn-primary loop-cta" autoFocus onClick={next}>
          {last ? (firstTime ? 'Start: sort your stuff' : 'Let’s play') : 'Next'}
        </button>
        <button className={`link-btn ob-skip ${last ? 'hide' : ''}`} onClick={finish} tabIndex={last ? -1 : 0}>Skip</button>
      </div>
    </div>
  );
}

/** "Move-in day · 3 of 9 sorted" while it's going on. */
export function MoveInChip() {
  const status = useGame((s) => s.moveIn?.status);
  const intro = useGame((s) => s.moveIn?.introSeen);
  const left = useGame((s) => moveInLeft(s.clutter));
  const hidden = useUI((s) => !!(s.menu || s.panel || s.sorting));
  if (status !== 'todo' || !intro || hidden) return null;
  const total = MOVE_IN_STUFF.length;
  const done = Math.max(0, total - left);
  return (
    <button className="movein-chip" onClick={() => useUI.getState().toast('Click the things with a ? above them to sort them')}>
      <span className="movein-label">Move-in day</span>
      <span className="movein-bar" aria-hidden><span style={{ width: `${(done / total) * 100}%` }} /></span>
      <span className="movein-count">{done} of {total} sorted</span>
    </button>
  );
}

/** Decide what happens to one thing on the floor. */
export function SortCard() {
  const id = useUI((s) => s.sorting);
  const piece = useGame((s) => s.clutter.find((c) => c.id === id));
  const close = () => useUI.getState().closeSort();
  useEffect(() => {
    if (!id) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [id]);
  useEffect(() => { if (id && !piece) close(); }, [id, piece]);
  const d = piece && describeStuff(piece.stuff);
  if (!d) return null;
  const choose = (action) => {
    const r = useGame.getState().sortStuff(piece.id, action);
    if (!r) return;
    sfx(SOUND[action] || 'pop');
    const ui = useUI.getState();
    ui.closeSort();
    ui.toast(`${DONE[action]} · +${r.points}${r.money ? ` · $${r.money} into your jar` : ''}`);
    if (r.levels?.length) ui.queueLevelUps(r.levels);
    if (r.finishedMoveIn) ui.setMoveInSummary(true);
  };
  const sub = (a) => (a === 'sell' || a === 'return') && d.worth[a] ? `+$${d.worth[a]} to your jar` : SORT_ACTIONS[a].hint;
  return (
    <div className="loop-layer" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="loop-card sort-card" role="dialog" aria-modal="true" aria-labelledby="sort-title">
        <button className="icon-btn ghost loop-x" onClick={close} aria-label="Not now"><X size={18} /></button>
        <div className="sort-emoji" aria-hidden>{d.emoji}</div>
        <h2 id="sort-title">{d.name}</h2>
        <p className="sort-story">{d.story}</p>
        <span className="sort-fact">{d.fact}</span>
        <div className={`sort-actions n${d.actions.length}`}>
          {d.actions.map((a) => (
            <button key={a} className={`sort-btn sort-${a}`} onClick={() => choose(a)}>
              <b>{SORT_ACTIONS[a].label}</b><small>{sub(a)}</small>
            </button>
          ))}
        </div>
        {piece.stuff.moveIn && <p className="xs muted" style={{ margin: 0 }}>No wrong answers: keeping what you love is the point.</p>}
      </div>
    </div>
  );
}

/** The end of move-in day: what you did, and what happens next. */
export function MoveInSummary() {
  const show = useUI((s) => s.moveInSummary);
  const sorted = useGame((s) => s.moveIn?.sorted || {});
  const saved = useGame((s) => s.jar?.saved || 0);
  useEffect(() => { if (show) sfx('chime'); }, [show]);
  if (!show) return null;
  const total = MOVE_IN_STUFF.length;
  const kept = sorted.keep || 0;
  const rows = Object.entries(DONE).map(([k, label]) => [label, sorted[k] || 0]).filter(([, n]) => n);
  const close = () => useUI.getState().setMoveInSummary(false);
  return (
    <div className="loop-layer" role="dialog" aria-modal="true" aria-labelledby="movein-done">
      <div className="loop-card intro">
        <p className="loop-kicker">Move-in day · done</p>
        <h2 id="movein-done">You moved in with {total} things. <em>{kept === 0 ? 'You let them all go.' : `You kept ${kept}.`}</em></h2>
        <div className="summary-chips">{rows.map(([label, n]) => <span key={label} className="summary-chip"><b>{n}</b> {label.toLowerCase()}</span>)}</div>
        {saved > 0 && <p className="summary-money">${saved} back in your savings jar</p>}
        <p className="xs muted" style={{ marginTop: 0 }}>+{MOVE_IN_BONUS} bonus points for settling in.</p>
        <div className="next-steps">
          <p><span aria-hidden>📱</span> <b>Now your phone will buzz</b> with flash sales, drops and hauls, like real life. Buy it, put it on your wishlist for {Math.round(WISHLIST_WAIT_SEC / 60)} minutes, or skip it. Mimo shows you the trick behind each one.</p>
          <p><span aria-hidden>🧾</span> <b>Log your real receipts</b> in the journal to see what your real shopping does to your room.</p>
        </div>
        <button className="btn btn-primary loop-cta" autoFocus onClick={() => { sfx('pop'); close(); }}>Let’s go</button>
      </div>
    </div>
  );
}
