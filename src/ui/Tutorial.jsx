// The hands-on tutorial: a few coach marks that walk a new player through the core loop.
// 1. log a receipt (a sample one works)  2. see the XP bar  3. (if messy) the broom  4. place a piece of furniture.
// Progress lives in the save (game.tutorial) so a reload picks up where you left off.
// Targets are found by their data-tut attribute (or a CSS selector), so the bubbles follow the real buttons.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useUI } from './uiStore.js';
import { useGame } from '../game/store.js';

const STEPS = ['welcome', 'receipt', 'xp', 'mess', 'decorate', 'finish'];
const tut = (name) => `[data-tut="${name}"]`;

/** Which button to point at, and what to say, for the receipt step. */
function receiptHint(ui) {
  if (ui.panel !== 'journal') return { target: tut('scan'), text: 'Tap here to scan a receipt.' };
  switch (ui.journal.view) {
    case 'contents': return { target: tut('upload-receipt'), text: 'Start with a receipt.' };
    case 'home': return { target: tut('sample-receipt'), text: 'No receipt handy? Use this one.' };
    case 'review': return { target: tut('review-next'), text: 'Check the details, then tap here.' };
    case 'reflect': return { target: tut('reflect-submit'), text: 'Answer honestly, then get feedback.' };
    case 'assessment': return [ // Mimo may ask a question first; then Apply lights up
      { target: `${tut('apply')}:not([disabled])`, text: 'Mimo has read it. Apply it to your room.' },
      { target: '.verdict-card.unclear', text: 'Mimo has a question. Answer it, then tap Send.' },
    ];
    case 'result': return { target: tut('back-room'), text: 'Now go see your room.' };
    default: return null; // scanning, thinking…: stay quiet
  }
}

function decorateHint(ui) {
  if (ui.placement) return { target: tut('place-confirm'), text: 'Drag it where you like, then tap Place.' };
  if (ui.panel === 'catalogue') return { target: '.cat-card:not(.locked):not(.owned-out)', text: 'Pick something to put in your room.' };
  if (ui.panel) return null;
  return { target: tut('catalogue'), text: 'Your first furniture is unlocked. Open the catalogue.' };
}

export default function Tutorial() {
  const raw = useGame((s) => s.tutorial);
  const purchases = useGame((s) => s.purchases.length);
  const placed = useGame((s) => s.placed.length);
  const clutter = useGame((s) => s.clutter.length);
  const ui = useUI();
  const step = raw === 0 ? 'welcome' : raw;
  const go = (next) => useGame.getState().setTutorial(next);

  // What the player had when a step began, so "did they do it?" is a simple comparison.
  const base = useRef({ step: null, purchases: 0, placed: 0 });
  if (base.current.step !== step) base.current = { step, purchases, placed };

  // Advance when the player has actually done the thing.
  useEffect(() => {
    if (step === 'receipt' && purchases > base.current.purchases && ui.panel !== 'journal') go('xp');
    if (step === 'decorate' && placed > base.current.placed && !ui.placement) go('finish');
  }, [step, purchases, placed, ui.panel, ui.placement]);

  if (!STEPS.includes(step)) return null;
  // Out of the way while menus, level-ups, the mess dialog or first-person view are up.
  if (ui.menu || ui.levelUps.length || ui.dirtyOpen || ui.view === 'eyes') return null;

  const skip = () => go('done');

  if (step === 'welcome') {
    return (
      <Card title="Welcome to Mimo">
        <p>Every purchase you log shapes this room. Let&apos;s log your first one.</p>
        <div className="tut-actions">
          <button className="btn btn-ghost btn-sm" onClick={skip}>Skip</button>
          <button className="btn btn-primary" onClick={() => go('receipt')}>Show me</button>
        </div>
      </Card>
    );
  }
  if (step === 'finish') {
    return (
      <Card title="That's the loop">
        <p>Log a purchase, earn XP, decorate. Journal pages and goals earn XP too.</p>
        <div className="tut-actions">
          <button className="btn btn-primary" onClick={() => go('done')}>Let&apos;s go</button>
        </div>
      </Card>
    );
  }
  if (step === 'xp') {
    return (
      <Mark options={[{ target: tut('xp'), text: 'Mindful buys fill your XP bar. Level up to unlock furniture.' }]} onSkip={skip} next={() => go(clutter ? 'mess' : 'decorate')}
      />
    );
  }
  if (step === 'mess') {
    return (
      <Mark options={[{ target: tut('broom'), text: "Impulse buys leave a mess. Cleaning it costs this level's XP." }]} onSkip={skip} next={() => go('decorate')}
      />
    );
  }
  const hint = step === 'receipt' ? receiptHint(ui) : decorateHint(ui);
  if (!hint) return null;
  return <Mark options={[].concat(hint)} onSkip={skip} stepNo={step === 'receipt' ? 1 : 2} />;
}

function Card({ title, children }) {
  return (
    <div className="tut-layer" role="dialog" aria-modal="false" aria-labelledby="tut-title">
      <div className="tut-card">
        <h2 id="tut-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** Find the target on screen, ring it, and float a bubble next to it. */
function Mark({ options, next, onSkip, stepNo }) {
  const [found, setFound] = useState(null); // { rect, i }: the first option that's on screen
  const rect = found?.rect;
  const text = found ? options[found.i].text : '';
  const key = options.map((o) => o.target).join('|');
  const seen = useRef('');
  const bubble = useRef(null);
  const [size, setSize] = useState({ w: 260, h: 90 });

  useEffect(() => {
    let alive = true;
    const find = () => {
      if (!alive) return;
      let i = -1, r = null;
      for (let k = 0; k < options.length && !r; k++) {
        const b = document.querySelector(options[k].target)?.getBoundingClientRect();
        if (b && b.width) { i = k; r = b; }
      }
      // bring an off-screen target (e.g. a card deep in the catalogue) into view, once
      if (r && seen.current !== `${key}#${i}`) {
        seen.current = `${key}#${i}`;
        if (r.top < 0 || r.bottom > window.innerHeight) document.querySelector(options[i].target)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
      setFound((old) => {
        if (!r) return null;
        const o = old?.rect;
        if (old && old.i === i && Math.abs(o.x - r.x) < 1 && Math.abs(o.y - r.y) < 1 && Math.abs(o.width - r.width) < 1 && Math.abs(o.height - r.height) < 1) return old;
        return { i, rect: { x: r.x, y: r.y, width: r.width, height: r.height } };
      });
    };
    find();
    const id = setInterval(find, 200);
    window.addEventListener('resize', find);
    return () => { alive = false; clearInterval(id); window.removeEventListener('resize', find); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const b = bubble.current?.getBoundingClientRect();
    if (b && (Math.abs(b.width - size.w) > 1 || Math.abs(b.height - size.h) > 1)) setSize({ w: b.width, h: b.height });
  });

  if (!rect) return null;
  const vw = window.innerWidth, vh = window.innerHeight, gap = 14, pad = 6;
  let left, top, side;
  if (rect.x > vw * 0.72 && rect.height < 120) { // right-hand HUD buttons: bubble to the left
    side = 'left'; left = rect.x - pad - gap - size.w; top = rect.y + rect.height / 2 - size.h / 2;
  } else if (rect.y + rect.height + pad + gap + size.h < vh - 8) {
    side = 'below'; top = rect.y + rect.height + pad + gap; left = rect.x + rect.width / 2 - size.w / 2;
  } else {
    side = 'above'; top = rect.y - pad - gap - size.h; left = rect.x + rect.width / 2 - size.w / 2;
  }
  left = Math.max(12, Math.min(vw - size.w - 12, left));
  top = Math.max(12, Math.min(vh - size.h - 12, top));

  return (
    <>
      <div className="tut-ring" aria-hidden style={{ left: rect.x - pad, top: rect.y - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
      <div ref={bubble} className={`tut-bubble ${side}`} style={{ left, top }} role="status" aria-live="polite">
        {stepNo && <span className="tut-step">Step {stepNo} of 2</span>}
        <p>{text}</p>
        <div className="tut-actions">
          <button className="link-btn xs" onClick={onSkip}>Skip tutorial</button>
          {next && <button className="btn btn-primary btn-sm" onClick={next}>Next</button>}
        </div>
      </div>
    </>
  );
}
