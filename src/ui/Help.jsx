// The "?" help panel (FAQ + keyboard shortcuts) and the Settings pages
// "How to play" and "What is Mimo". Text lives in src/config/help.js.
import { Fragment } from 'react';
import { X } from 'lucide-react';
import { useUI } from './uiStore.js';
import { useGame } from '../game/store.js';
import { FAQ, SHORTCUTS, HOW_TO_PLAY, WHAT_IS_MIMO } from '../config/help.js';

/** "**bold** text" → text with <strong> parts. */
export function Rich({ text }) {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>));
}

export function HelpPanel() {
  const close = () => useUI.getState().closePanel();
  const openWhat = () => { useUI.getState().openMenu('settings'); useUI.getState().setMenuPage('what'); };
  return (
    <>
      <div className="scrim" onClick={close} />
      <aside className="sheet help-sheet" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <header className="sheet-head">
          <h2 id="help-title">Help</h2>
          <button className="icon-btn ghost" onClick={close} aria-label="Close"><X size={20} /></button>
        </header>
        <div className="sheet-body stack-lg">
          <p className="small muted help-lead">
            {WHAT_IS_MIMO.lead} <button className="link-btn" onClick={openWhat}>What is Mimo?</button>
          </p>
          <button className="btn btn-block" onClick={() => { close(); useGame.getState().setTutorial('welcome'); }}>Replay the tutorial</button>
          <section className="stack" aria-label="Questions">
            {FAQ.map((f, i) => (
              <details key={f.q} className="faq" open={i === 0}>
                <summary>{f.q}</summary>
                <ul>{f.a.map((line) => <li key={line}><Rich text={line} /></li>)}</ul>
              </details>
            ))}
          </section>
          <section className="stack" aria-labelledby="keys-title">
            <h3 id="keys-title">Keyboard shortcuts</h3>
            {SHORTCUTS.map((g) => (
              <div key={g.group} className="keys-group">
                <h4>{g.group}</h4>
                <dl className="keys">
                  {g.keys.map(([keys, what]) => (
                    <div key={what} className="keys-row">
                      <dt>{keys.map((k, j) => <Fragment key={k}>{j > 0 && <span className="keys-or">{keys.length === 4 ? '' : '/'}</span>}<kbd>{k}</kbd></Fragment>)}</dt>
                      <dd>{what}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </section>
        </div>
      </aside>
    </>
  );
}

/** Settings → HOW TO PLAY (receipt style: one line per step). */
export function HowToPlayPage() {
  return (
    <div className="receipt-help">
      <ol className="htp">
        {HOW_TO_PLAY.map((s, i) => (
          <li key={s.title}>
            <div className="htp-head"><span>{String(i + 1).padStart(2, '0')}</span><b>{s.title.toUpperCase()}</b></div>
            <p><Rich text={s.text} /></p>
          </li>
        ))}
      </ol>
      <p className="xs htp-more">Controls and shortcuts: the <b>?</b> button on the right of the screen.</p>
    </div>
  );
}

/** Settings → WHAT IS MIMO. */
export function WhatIsMimoPage() {
  return (
    <div className="receipt-help">
      <p className="what-lead">{WHAT_IS_MIMO.lead}</p>
      {WHAT_IS_MIMO.body.map((p) => <p key={p} className="small">{p}</p>)}
    </div>
  );
}
