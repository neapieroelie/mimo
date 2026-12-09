// Receipt-style menus from Angel's Figma: "Start Page" (menu-2.5) and
// "settingsMenu" (in-game), plus CREDITS on the same receipt.
import { useEffect, useRef, useState } from 'react';
import { useUI } from './uiStore.js';
import { CREDITS } from '../config/ui.js';
import { ReceiptCard, ReceiptHeader, ReceiptFooter, MenuRow, Rule, ICONS } from './brand/Brand.jsx';
import { useCloud, cloudConfigured, addEmail, sendSignInLink, signOut } from '../cloud/cloud.js';
import { HowToPlayPage, WhatIsMimoPage } from './Help.jsx';
import { lazy, Suspense } from 'react';
import { Play } from 'lucide-react';
const Showcase = lazy(() => import('./Showcase.jsx'));

export default function Menus() {
  const menu = useUI((s) => s.menu);
  const page = useUI((s) => s.menuPage);
  const first = useRef(null);
  useEffect(() => {
    first.current?.querySelector('button')?.focus();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const ui = useUI.getState();
      if (ui.menuPage !== 'main') ui.setMenuPage('main');
      else if (ui.menu === 'settings') ui.closeMenu();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu, page]);
  if (!menu) return null;

  const ui = useUI.getState();
  // paused (or starting): the receipt on the left, your character dancing on the right
  return (
    <div className={`menu-layer paused ${menu === 'start' ? 'start' : ''}`} onClick={(e) => { if (e.target === e.currentTarget && menu === 'settings') ui.closeMenu(); }}>
      {menu === 'settings' && (
        <button className="gear-hud resume-hud" onClick={() => ui.closeMenu()} aria-label="Resume" title="Resume (Esc)"><Play size={20} fill="currentColor" /></button>
      )}
      <div ref={first} className="pause-left">
        <ReceiptCard role="dialog" aria-modal="true" aria-label={menu === 'start' ? 'Mimo start menu' : 'Paused'}>
          {page === 'credits' ? <Credits /> : page === 'save' ? <SavePage />
            : page === 'howto' ? <InfoPage title="HOW TO PLAY"><HowToPlayPage /></InfoPage>
            : page === 'what' ? <InfoPage title="WHAT IS MIMO"><WhatIsMimoPage /></InfoPage>
            : menu === 'start' ? <StartMain /> : <SettingsMain />}
        </ReceiptCard>
      </div>
      <div className="pause-right" onClick={(e) => e.stopPropagation()}>
        <Suspense fallback={null}><Showcase key={menu} initial="wave" /></Suspense>
      </div>
    </div>
  );
}

function StartMain() {
  const ui = useUI.getState();
  const [note, setNote] = useState(null);
  const [showSound, setShowSound] = useState(false);
  return (
    <>
      <ReceiptHeader />
      <nav className="receipt-body" aria-label="Start menu">
        <MenuRow n={1} label="START GAME" onClick={() => ui.closeMenu()} />
        <MenuRow n={2} label="CREDITS" onClick={() => ui.setMenuPage('credits')} />
        <MenuRow n={3} label="SETTINGS" icon="gear" onClick={() => setShowSound((v) => !v)} />
        {showSound && <SoundRow />}
        {cloudConfigured && <MenuRow n={4} label="YOUR SAVE" onClick={() => ui.setMenuPage('save')} />}
        <MenuRow n={cloudConfigured ? 5 : 4} label="QUIT GAME" onClick={() => setNote(cloudConfigured ? 'Your progress is saved. You can close this tab any time.' : 'Your room is saved on this device. You can close this tab any time.')} />
        {note && <p className="xs" role="status" style={{ textAlign: 'center', paddingTop: 6 }}>{note}</p>}
      </nav>
      <ReceiptFooter />
    </>
  );
}

function SettingsMain() {
  const ui = useUI.getState();
  const rows = [
    ['CONTINUE', () => ui.closeMenu()],
    ['MUSIC', () => { ui.closeMenu(); ui.openPanel('music'); }],
    ['HOW TO PLAY', () => ui.setMenuPage('howto')],
    ['WHAT IS MIMO', () => ui.setMenuPage('what')],
    cloudConfigured && ['YOUR SAVE', () => ui.setMenuPage('save')],
    ['CREDITS', () => ui.setMenuPage('credits')],
    ['QUIT GAME', () => ui.openMenu('start')],
  ].filter(Boolean);
  return (
    <>
      <ReceiptHeader title="PAUSED" />
      <nav className="receipt-body" aria-label="Settings" style={{ paddingTop: 8 }}>
        {rows.map(([label, onClick], i) => <MenuRow key={label} n={i + 1} label={label} onClick={onClick} />)}
      </nav>
      <Rule />
      <SoundRow />
      <ReceiptFooter barcode={false} />
      <button className="btn btn-sm btn-ghost" style={{ justifySelf: 'center', marginTop: 6 }} onClick={() => { ui.closeMenu(); ui.openPanel('prototype'); }}>
        Prototype tools
      </button>
    </>
  );
}

/** Sound Slider (94:1193): the volume of everything (music, the TV, splashes…). */
function SoundRow() {
  const volume = useUI((s) => s.volume);
  const setVolume = useUI((s) => s.setVolume);
  return (
    <div>
      <div className="sound">
        <button className="icon-toggle" onClick={() => setVolume(0)} aria-label="Mute"><img src={ICONS.mute} alt="" /></button>
        <input type="range" min="0" max="100" value={volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" />
        <button className="icon-toggle" onClick={() => setVolume(100)} aria-label="Full volume"><img src={ICONS.volume} alt="" /></button>
      </div>
      <p className="xs" style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: -6, paddingBottom: 8 }}>Volume for music and sounds. Pick what the record player plays under MUSIC.</p>
    </div>
  );
}

/** A settings page with a title, some content and BACK. */
function InfoPage({ title, children }) {
  const ui = useUI.getState();
  return (
    <>
      <ReceiptHeader title={title} />
      {children}
      <nav className="receipt-body" style={{ padding: '4px 25px' }}>
        <MenuRow n={1} label="BACK" onClick={() => ui.setMenuPage('main')} />
      </nav>
      <ReceiptFooter barcode={false} />
    </>
  );
}

function Credits() {
  const ui = useUI.getState();
  return (
    <>
      <ReceiptHeader title="CREDITS" />
      <div className="credits">
        {CREDITS.map((c) => (
          <div key={c.name} className="who"><b>{c.name.toUpperCase()}</b><span>×1</span><span className="role">{c.role}</span></div>
        ))}
        <Rule />
        <div className="receipt-line total"><span>TEAM</span><span>4</span></div>
      </div>
      <nav className="receipt-body" style={{ padding: '4px 25px' }}>
        <MenuRow n={1} label="BACK" onClick={() => ui.setMenuPage('main')} />
      </nav>
      <ReceiptFooter />
    </>
  );
}

/* ── Your save (cloud saves, Supabase) ─────────────────── */
const STATUS = {
  connecting: 'Connecting…',
  saving: 'Saving…',
  saved: 'Saved to the cloud',
  offline: 'Offline: saved on this device, will sync when you’re back',
  error: 'Couldn’t reach the cloud: saved on this device for now',
  off: 'Saved on this device',
};

function SavePage() {
  const ui = useUI.getState();
  const cloud = useCloud();
  const [mode, setMode] = useState(null); // 'add' | 'signin' | 'signout'
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const run = (fn, done) => async (e) => {
    e?.preventDefault?.();
    setBusy(true);
    setNote(null);
    try { await fn(); setNote(done); setMode(null); } catch (err) { setNote(err.message || 'Something went wrong. Try again.'); }
    setBusy(false);
  };
  const valid = /.+@.+\..+/.test(email.trim());
  return (
    <>
      <ReceiptHeader title="YOUR SAVE" />
      <div className="receipt-body save-page" style={{ paddingTop: 8 }}>
        <div className="receipt-line"><span>STATUS</span><span className="save-status">{STATUS[cloud.status] || cloud.status}</span></div>
        <div className="receipt-line"><span>PLAYER</span><span>{cloud.guest ? 'GUEST' : cloud.email}</span></div>
        {cloud.pendingEmail && <p className="xs" role="status">Check {cloud.pendingEmail} for a link to confirm it. Your save stays as it is meanwhile.</p>}
        <Rule />
        {cloud.guest ? (
          <p className="xs">You’re playing as a guest: your progress is saved, but only reachable from this browser. Add your email to keep it if you clear your browser or switch devices. No password: we send you a link.</p>
        ) : (
          <p className="xs">Your progress is saved to {cloud.email}. On another device, choose “Use my save here” and open the link we email you.</p>
        )}

        {mode === 'add' || mode === 'signin' ? (
          <form className="save-form" onSubmit={run(
            () => (mode === 'add' ? addEmail(email.trim()) : sendSignInLink(email.trim())),
            mode === 'add' ? `Link sent to ${email.trim()}. Open it to confirm.` : `Link sent to ${email.trim()}. Open it on this device to load your save.`,
          )}>
            <label className="xs" htmlFor="save-email">{mode === 'add' ? 'Your email' : 'The email your save is under'}</label>
            <input id="save-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            {mode === 'signin' && <p className="xs">This device’s guest progress will be replaced by that save.</p>}
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setMode(null)}>Cancel</button>
              <button type="submit" className="btn btn-sm btn-primary" disabled={!valid || busy}>{busy ? 'Sending…' : 'Send link'}</button>
            </div>
          </form>
        ) : mode === 'signout' ? (
          <div className="save-form" role="alertdialog" aria-label="Sign out">
            <p className="xs">Sign out of {cloud.email}? Your save stays safe in the cloud; this device starts a fresh guest game.</p>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn btn-sm btn-ghost" onClick={() => setMode(null)}>Cancel</button>
              <button className="btn btn-sm btn-primary" disabled={busy} onClick={run(signOut, 'Signed out. This is a fresh guest game.')}>Sign out</button>
            </div>
          </div>
        ) : null}
        {note && <p className="xs" role="status" style={{ textAlign: 'center' }}>{note}</p>}
      </div>
      <nav className="receipt-body" style={{ padding: '4px 25px' }} aria-label="Save options">
        {!mode && cloud.guest && <MenuRow n={1} label="ADD MY EMAIL" onClick={() => { setMode('add'); setNote(null); }} />}
        {!mode && <MenuRow n={cloud.guest ? 2 : 1} label="USE MY SAVE HERE" onClick={() => { setMode('signin'); setNote(null); }} />}
        {!mode && !cloud.guest && <MenuRow n={2} label="SIGN OUT" onClick={() => { setMode('signout'); setNote(null); }} />}
        <MenuRow n={3} label="BACK" onClick={() => ui.setMenuPage('main')} />
      </nav>
      <ReceiptFooter barcode={false} />
    </>
  );
}

