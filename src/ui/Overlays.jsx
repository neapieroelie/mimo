// Level-up celebration, toasts and the prototype/testing panel.
import { useEffect, useMemo, useState } from 'react';
import { sfx } from '../audio/engine.js';
import { X, Sparkles, RotateCcw, Plus, Package, DoorOpen } from 'lucide-react';
import { roomById } from '../config/rooms.js';
import { basicsFor } from '../game/logic/progression.js';
import { doorsFor } from '../game/logic/rooms.js';
import { walkToDoor } from '../scene/travel.js';
import { useGame, SAVE_KEY } from '../game/store.js';
import { useUI } from './uiStore.js';
import { furnitureById, clothingById, PLACEHOLDERS } from '../config/assets.js';
import { LEVELS } from '../config/progression.js';
import { Thumb } from './Catalogue.jsx';
import { ReceiptCard, ReceiptHeader, ReceiptFooter, Rule } from './brand/Brand.jsx';

export function LevelUp() {
  const level = useUI((s) => s.levelUps[0]);
  const panel = useUI((s) => s.panel);
  const menu = useUI((s) => s.menu);
  const confetti = useMemo(() => Array.from({ length: 28 }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 0.8, color: ['#D6B4B0', '#E4D3A5', '#B6C1A8', '#B4C2CB', '#C6BCCB'][i % 5],
  })), [level?.level]); // eslint-disable-line react-hooks/exhaustive-deps
  const loopBusy = useUI((s) => !!(s.sorting || s.moveInSummary || (s.tempt && s.tempt.phase !== 'buzz')));
  const showing = !!level && !panel && !menu && !loopBusy; // after the card you're looking at
  useEffect(() => { if (showing) sfx('chime'); }, [showing, level?.level]);
  if (!showing) return null; // wait until panels and menus close

  const furniture = [...basicsFor(level), ...level.unlocks].map((id) => furnitureById[id]).filter(Boolean);
  const clothes = (level.clothing || []).map((id) => clothingById[id]).filter(Boolean);
  const room = level.room && level.level > 1 ? roomById[level.room] : null;
  const done = (openCatalogue) => {
    useUI.getState().shiftLevelUp();
    useGame.getState().markLevelSeen();
    if (openCatalogue) { useUI.getState().setCatalogueTab('furniture'); useUI.getState().openPanel('catalogue'); }
  };
  return (
    <div className="menu-layer">
      <div className="confetti" aria-hidden>{confetti.map((c, i) => <i key={i} style={{ left: `${c.left}%`, animationDelay: `${c.delay}s`, background: c.color }} />)}</div>
      <ReceiptCard role="alertdialog" aria-labelledby="lu-title" className="levelup-receipt">
        <ReceiptHeader title={<span id="lu-title">LEVEL UP · LEVEL {level.level}</span>} />
        <p className="small" style={{ padding: '12px 0 6px' }}>
          Your mindful choices unlocked {room ? <>the <strong>{room.name}</strong> (with its basics){level.unlocks.length || clothes.length ? <> and <strong>{level.label}</strong></> : null}</> : <strong>{level.label}</strong>}.
          {level.level === LEVELS[LEVELS.length - 1].level && <> Every room in the house is open now. Keep decorating: it’s your home.</>}
        </p>
        <div className="unlock-list" style={{ margin: '8px 0' }}>
          {room && (
            <div className="u"><span className="room-tile" style={{ background: room.theme.accent }}><DoorOpen size={34} aria-hidden /></span><span className="shop-name" style={{ fontSize: 13 }}>{room.name}</span></div>
          )}
          {[...furniture, ...clothes].slice(0, room ? 2 : 3).map((it) => (
            <div key={it.id} className="u"><Thumb file={it.file} thumb={it.thumb} alt="" /><span className="shop-name" style={{ fontSize: 13 }}>{it.name}</span></div>
          ))}
        </div>
        <Rule />
        {room && <div className="receipt-line"><span>NEW ROOM</span><span>{room.name.toUpperCase()}</span></div>}
        {furniture.length > 0 && <div className="receipt-line"><span>FURNITURE</span><span>×{furniture.length}</span></div>}
        {clothes.length > 0 && <div className="receipt-line"><span>CLOTHING</span><span>×{clothes.length}</span></div>}
        <div className="receipt-line"><span>PRICE</span><span>$0.00</span></div>
        <Rule />
        <div className="receipt-line total"><span>LEVEL</span><span className="xp">{level.level}</span></div>
        <div className="stack" style={{ marginTop: 16, justifyItems: 'center' }}>
          {furniture.length + clothes.length > 0 && (
            <button className="btn btn-big" style={{ fontSize: 24, minHeight: 60 }} onClick={() => done(true)}>See what’s new</button>
          )}
          {room && room.id !== useGame.getState().currentRoom && (
            <button className={furniture.length + clothes.length > 0 ? 'btn btn-sm' : 'btn btn-big'} style={furniture.length + clothes.length > 0 ? undefined : { fontSize: 24, minHeight: 60 }} onClick={() => {
              done(false);
              const door = doorsFor(useGame.getState().currentRoom).find((d) => d.to === room.id);
              if (door) walkToDoor(door);
            }}>
              <DoorOpen size={16} aria-hidden /> Walk to the {room.name}
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => done(false)}>Later</button>
        </div>
        <ReceiptFooter barcode={false} />
      </ReceiptCard>
    </div>
  );
}

/** Cream fade while walking through a door. */
export function RoomFade() {
  const fade = useUI((s) => s.fade);
  return <div className={`room-fade ${fade ? 'on' : ''}`} aria-hidden />;
}

export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  return <div className="toasts" role="status" aria-live="polite">{toasts.map((t) => <div key={t.id} className="toast">{t.text}</div>)}</div>;
}

export function PrototypePanel() {
  const status = useUI((s) => s.aiStatus);
  const g = useGame();
  const close = () => useUI.getState().closePanel();
  const [confirmReset, setConfirmReset] = useState(false);
  const reset = () => {
    g.resetSave();
    useUI.getState().resetJournal();
    close();
  };
  const placeholders = Object.entries(PLACEHOLDERS).filter(([, v]) => !v.file);
  return (
    <>
      <div className="scrim" onClick={close} />
      <aside className="sheet" role="dialog" aria-modal="true" aria-labelledby="proto-title">
        <header className="sheet-head">
          <h2 id="proto-title">Prototype</h2>
          <button className="icon-btn ghost" onClick={close} aria-label="Close"><X size={20} /></button>
        </header>
        <div className="sheet-body stack-lg">
          <section className="stack">
            <h3>AI connection</h3>
            {status.live
              ? <div className="notice good small"><Sparkles size={18} style={{ flex: 'none' }} /><span><strong>Live AI</strong>: receipts and feedback come from {status.model} through the server.</span></div>
              : <div className="notice demo small"><Sparkles size={18} style={{ flex: 'none' }} /><span><strong>Demo mode, simulated AI.</strong> No API key is configured on the server, so receipt reading returns sample data and feedback uses keyword rules. See README → “AI setup”.</span></div>}
          </section>
          <section className="stack">
            <h3>Temporary placeholders</h3>
            <ul className="small" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
              {placeholders.map(([k, v]) => <li key={k}>{v.note}</li>)}
              <li>Set names (“Set 1–3”) and the progression numbers are placeholders awaiting team approval.</li>
            </ul>
          </section>
          <section className="stack">
            <h3>Testing tools</h3>
            <p className="xs muted">These change the save on this device only and aren’t part of the game.</p>
            <div className="row wrap">
              <button className="btn btn-sm" onClick={() => g.devAddPoints(20)}><Plus size={14} /> 20 points</button>
              <button className="btn btn-sm" onClick={() => g.devAddPoints(LEVELS.at(-1).threshold)}><Plus size={14} /> Max level</button>
              <button className="btn btn-sm" onClick={() => g.devAddClutter(3, 'clothing')}><Package size={14} /> Clothing mess</button>
              <button className="btn btn-sm" onClick={() => g.devAddClutter(3, 'food')}><Package size={14} /> Food mess</button>
              <button className="btn btn-sm" onClick={() => g.devAddClutter(3, 'electronics')}><Package size={14} /> Boxes</button>
              <button className="btn btn-sm btn-rose" onClick={() => setConfirmReset(true)}><RotateCcw size={14} /> Reset save</button>
            </div>
            {confirmReset && (
              <div className="notice warn small" role="alertdialog">
                <div className="stack" style={{ gap: 8 }}>
                  <span>Reset the prototype? This clears points, purchases, clutter and room layout on this device and can’t be undone.</span>
                  <div className="row">
                    <button className="btn btn-sm btn-ghost" onClick={() => setConfirmReset(false)}>Cancel</button>
                    <button className="btn btn-sm btn-rose" onClick={reset}>Reset everything</button>
                  </div>
                </div>
              </div>
            )}
          </section>
          <section className="stack small muted">
            <h3 style={{ color: 'var(--text)' }}>Save data</h3>
            <span>Stored in this browser (localStorage key <code>{SAVE_KEY}</code>): level, points, purchases (no images), room layout, clutter, outfit.</span>
            <span>Lifetime points {g.lifetimePoints} · available {g.availablePoints} · {g.purchases.length} purchases · {g.placed.length} placed · {g.clutter.length} clutter</span>
          </section>
        </div>
      </aside>
    </>
  );
}
