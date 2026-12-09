import { useEffect, useState } from 'react';
import { Sparkles, RotateCw, RotateCcw, Move, PackageOpen, Check, X, Leaf, ChevronsUp, Eye, Hand, Tv, Pause, Disc3 } from 'lucide-react';
import { queueJump, actor } from '../scene/actorState.js';
import { Logo, ICONS } from './brand/Brand.jsx';
import { useGame } from '../game/store.js';
import { useUI } from './uiStore.js';
import { useMusic } from '../audio/music.js';
import { levelInfo } from '../game/logic/progression.js';
import { conditionFor } from '../game/logic/clutter.js';
import { resolvePlacement, worldOf, TURN_STEP, TURN_BIG } from '../game/logic/placement.js';
import { furnitureById } from '../config/assets.js';
import { levelForPoints } from '../game/logic/progression.js';
import { roomById } from '../config/rooms.js';
import { doorwaysFor } from '../game/logic/rooms.js';
import { interact, useProps, isOn } from '../scene/interact.js';
import { rotateItem, startMove, putAway } from './furnitureActions.js';
import { interactionFor, actionLabel } from '../config/interactions.js';

export default function HUD() {
  const lifetime = useGame((s) => s.lifetimePoints);
  const clutter = useGame((s) => s.clutter);
  const ui = useUI();
  const info = levelInfo(lifetime);
  const condition = conditionFor(clutter.length);
  const room = roomById[useGame((s) => s.currentRoom)];
  // once, after an old save got doors: say what was put away
  const doorwayNotice = useGame((s) => s.doorwayNotice);
  useEffect(() => {
    if (!doorwayNotice || ui.menu) return; // wait until the start menu is gone
    ui.toast(`The house was rearranged, so ${doorwayNotice} ${doorwayNotice === 1 ? 'item was' : 'items were'} put away. ${doorwayNotice === 1 ? 'It’s' : 'They’re'} still in your Catalogue.`, 6000);
    useGame.getState().clearDoorwayNotice();
  }, [doorwayNotice, ui.menu]); // eslint-disable-line react-hooks/exhaustive-deps
  const busy = ui.placement || ui.selectedUid || ui.dirtyOpen || ui.menu;

  // Esc with nothing open pauses (looked at before other Esc handlers close things)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const u = useUI.getState();
      const busyNow = u.menu || u.panel || u.placement || u.selectedUid || u.dirtyOpen || u.view === 'eyes' || u.levelUps.length || document.fullscreenElement;
      if (!busyNow) setTimeout(() => { const v = useUI.getState(); if (!v.menu && !v.panel) v.openMenu('settings'); }, 0);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  // menu shortcuts: J journal, C catalogue, ? help (press again to close)
  useEffect(() => {
    const PANELS = { j: 'journal', c: 'catalogue', '?': 'help', r: 'scan' };
    const onKey = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const panel = PANELS[e.key.toLowerCase()];
      const u = useUI.getState();
      if (!panel || u.menu || u.placement || u.view === 'eyes' || u.levelUps.length) return;
      e.preventDefault();
      if (panel === 'scan') { if (!u.panel && !u.selectedUid) u.openJournalAt('home'); return; }
      if (u.panel === panel) u.closePanel(); else if (!u.panel || panel === 'help') { if (panel === 'journal') u.openJournalAt('contents'); else u.openPanel(panel); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (ui.view === 'eyes') return <EyesOverlay />;

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="hud-left">
          <XpBar info={info} />
          <button className={`broom-hud ${clutter.length ? 'dirty' : ''}`} data-tut="broom" onClick={() => ui.openDirty()}
            aria-label={clutter.length ? `Clean your room (${clutter.length} mess)` : 'Clean your room'} title={clutter.length ? 'Clean your room' : 'Your room is clean'}>
            <img src={ICONS.broom} alt="" />
            {clutter.length > 0 && <span className="broom-dot" aria-hidden>{clutter.length}</span>}
          </button>
          {clutter.length > 0 && <span className="mess-chip">{condition.label}</span>}
        </div>
        <div className="hud-right">
          <ModeChip />
          {!ui.menu && (
            <button className="gear-hud pause-hud" onClick={() => ui.openMenu('settings')} aria-label="Pause" title="Pause (Esc)">
              <Pause size={20} fill="currentColor" />
            </button>
          )}
        </div>
      </div>

      {!ui.menu && !ui.panel && (
        <button className="help-hud" onClick={() => ui.openPanel('help')} aria-label="Help: how to play and keyboard shortcuts" title="Help (?)">?</button>
      )}

      {!busy && !ui.panel && (
        <>
          {/* Angel's Frame 1: catalogue, scan a receipt and the journal, each its own button */}
          <nav className="hud-side" aria-label="Main">
            <button className="side-btn" data-tut="catalogue" onClick={() => ui.openPanel('catalogue')} aria-label="Catalogue: decorate your room" title="Catalogue (C)">
              <span className="side-art cart"><img src={ICONS.cart} alt="" /></span><span>catalogue</span>
            </button>
            <button className="side-btn" data-tut="scan" onClick={() => ui.openJournalAt('home')} aria-label="Scan a receipt" title="Scan a receipt (R)">
              <span className="side-art receipt"><img src={ICONS.receipt} alt="" /></span><span>scan receipt</span>
            </button>
            <button className="side-btn" data-tut="journal" onClick={() => ui.openJournalAt('contents')} aria-label="Journal: your entries, level and goals" title="Journal (J)">
              <span className="side-art journal"><img src={ICONS.journal} alt="" /></span><span>journal</span>
            </button>
          </nav>
          <button className="proto-chip" onClick={() => ui.openPanel('prototype')}>Prototype</button>
          <div className="move-controls">
            <button className="jump-hud eyes-hud" onClick={() => ui.enterEyes()} aria-label="Eyes view: see the room through your character" title="Eyes view (V)">
              <span className="disc"><Eye size={28} aria-hidden /></span><span>eyes</span>
            </button>
            <button className="jump-hud" onPointerDown={(e) => { e.preventDefault(); queueJump(); }} onKeyDown={(e) => { if (e.key === 'Enter') queueJump(); }} aria-label="Jump" title="Jump (Space)">
              <span className="disc"><ChevronsUp size={30} aria-hidden /></span><span>jump</span>
            </button>
          </div>
        </>
      )}

      {ui.placement && <PlacementBar />}
      {ui.selectedUid && !ui.placement && <SelectionBar />}
      {ui.dirtyOpen && <DirtyRoom />}
    </div>
  );
}

/* ── Eyes view: almost nothing on screen ─────────────── */
function EyesOverlay() {
  const exitEyes = useUI((s) => s.exitEyes);
  const room = roomById[useGame((s) => s.currentRoom)];
  // leaving browser fullscreen (Esc) also leaves the eyes view
  useEffect(() => {
    let wasFull = !!document.fullscreenElement;
    const onChange = () => {
      const full = !!document.fullscreenElement;
      if (wasFull && !full) exitEyes();
      wasFull = full;
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [exitEyes]);
  return (
    <div className="hud eyes-overlay">
      <p className="eyes-hint" role="status">
        <span className="kbd-only">Drag to look · WASD to walk · ← → to turn · Space to jump · click or E to use things · V or Esc to leave</span>
        <span className="touch-only">Drag to look · stick to walk · tap the floor to go there</span>
      </p>
      <p className="eyes-room"><span className="room-dot" style={{ background: room.theme.accent }} aria-hidden />{room.name}</p>
      <button className="eyes-exit" onClick={exitEyes} aria-label="Leave eyes view" title="Leave eyes view (V or Esc)">
        <img src={ICONS.close} alt="" />
      </button>
      <span className="eyes-crosshair" aria-hidden />
      <Joystick />
      <button className="jump-hud eyes-jump" onPointerDown={(e) => { e.preventDefault(); queueJump(); }} onKeyDown={(e) => { if (e.key === 'Enter') queueJump(); }} aria-label="Jump" title="Jump (Space)">
        <span className="disc"><ChevronsUp size={30} aria-hidden /></span>
      </button>
    </div>
  );
}

/** Touch joystick: writes −1..1 into actor.stick (read by the character every frame). */
function Joystick() {
  const [knob, setKnob] = useState([0, 0]);
  const R = 46;
  const update = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    let dx = e.clientX - (box.left + box.width / 2);
    let dy = e.clientY - (box.top + box.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    actor.stick = [dx / R, dy / R];
    setKnob([dx, dy]);
  };
  const release = () => { actor.stick = [0, 0]; setKnob([0, 0]); };
  return (
    <div
      className="joystick"
      aria-hidden
      onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic events */ } update(e); }}
      onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') update(e); }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span className="knob" style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }} />
    </div>
  );
}

/* ── House map: the floor plan, where you are, what's locked ── */
const SHORT = { bathroom: 'Bath', bedroom: 'Bed', living_room: 'Living', kitchen: 'Kitchen', office: 'Office' };

function ModeChip() {
  const status = useUI((s) => s.aiStatus);
  const openPanel = useUI((s) => s.openPanel);
  if (!status.checked) return null;
  return (
    <button
      className={`mode-chip ${status.live ? 'live' : ''}`}
      onClick={() => openPanel('prototype')}
      title={status.live ? `Live AI: ${status.model}` : 'No AI key configured — receipt reading and feedback are simulated'}
    >
      <Sparkles size={14} aria-hidden /> {status.live ? 'Live AI' : <>Demo mode<span className="mode-long"> · simulated AI</span></>}
    </button>
  );
}

/* ── Furniture placement ─────────────────────────────── */
function PlacementBar() {
  const placement = useUI((s) => s.placement);
  const placed = useGame((s) => s.placed);
  const item = furnitureById[placement.itemId];
  const opts = (p) => ({ pos: p.pos, deg: p.deg, wall: p.wall, along: p.along, ignoreUid: p.uid, doorways: doorwaysFor(useGame.getState().currentRoom) });
  const result = resolvePlacement(placed, placement.itemId, opts(placement));

  const confirm = () => {
    const p = useUI.getState().placement;
    const r = resolvePlacement(useGame.getState().placed, p.itemId, opts(p));
    if (!r.valid) { useUI.getState().toast(r.reason || 'Can’t place here'); return; }
    const name = furnitureById[p.itemId].name;
    const g = useGame.getState();
    if (p.mode === 'move') { g.moveItem(p.uid, r.placement); useUI.getState().toast(`${name} moved`); }
    else if (p.fromUid) {
      // it was in another room: it moves here (there's only one of it)
      const putAwayCount = g.bringItem(p.fromRoom, p.fromUid, r.placement);
      if (putAwayCount == null) { useUI.getState().toast(`Couldn’t find the ${name.toLowerCase()} in the ${roomById[p.fromRoom]?.name ?? 'other room'}`); useUI.getState().endPlacement(); return; }
      useUI.getState().toast(`${name} brought over from the ${roomById[p.fromRoom].name}${putAwayCount ? ` · what was on it went back to your Catalogue` : ''}`);
    } else if (!g.placeItem(r.placement)) {
      useUI.getState().toast(`You’ve already placed your ${name.toLowerCase()}`);
    } else useUI.getState().toast(`${name} placed`);
    useUI.getState().endPlacement();
  };
  // turning: the button and R turn 45°, Q / E turn 15° (Shift+R the other way)
  const turnBy = (step) => {
    const p = useUI.getState().placement;
    const deg = ((((p.userDeg ?? p.deg ?? 0) + step) % 360) + 360) % 360;
    useUI.getState().updatePlacement({ deg, userDeg: deg });
  };
  const cancel = () => useUI.getState().endPlacement();

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'r' || e.key === 'R') turnBy(e.shiftKey ? -TURN_BIG : TURN_BIG);
      if (e.key === 'e' || e.key === 'E') turnBy(TURN_STEP);
      if (e.key === 'q' || e.key === 'Q') turnBy(-TURN_STEP);
      if (e.key === 'Escape') cancel();
      if (e.key === 'Enter') confirm();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mimo:confirm-placement', confirm);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mimo:confirm-placement', confirm); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const hint = item.kind === 'wall' ? 'Point at a wall' : item.kind === 'decor' ? 'Floor or a table top' : item.seat ? 'Bring it to a table to tuck it in' : 'Tap a spot, then place';
  return (
    <div className="toolbar" role="toolbar" aria-label="Place furniture">
      <span className="title">{item.name}</span>
      <span className={`hint ${result.valid ? '' : 'bad'}`}>{result.valid ? hint : result.reason}</span>
      {item.kind !== 'wall' && (
        <span className="turn-group" role="group" aria-label="Turn">
          <button className="btn btn-sm btn-icon" onClick={() => turnBy(-TURN_STEP)} title="Turn 15° left (Q)" aria-label="Turn 15 degrees left"><RotateCcw size={15} /></button>
          <button className="btn btn-sm" onClick={() => turnBy(TURN_BIG)} title="Rotate 45° (R) · fine: Q / E"><RotateCw size={16} /> {Math.round(placement.deg || 0)}°</button>
          <button className="btn btn-sm btn-icon" onClick={() => turnBy(TURN_STEP)} title="Turn 15° right (E)" aria-label="Turn 15 degrees right"><RotateCw size={15} /></button>
        </span>
      )}
      <span className="toolbar-sep" />
      <button className="btn btn-sm btn-ghost" onClick={cancel}><X size={16} /> Cancel</button>
      <button className="btn btn-sm btn-primary" data-tut="place-confirm" onClick={confirm} disabled={!result.valid}><Check size={16} /> Place</button>
    </div>
  );
}

function SelectionBar() {
  const uid = useUI((s) => s.selectedUid);
  const p = useGame((s) => s.placed.find((x) => x.uid === uid));
  const toggled = useProps((s) => s.toggled);
  useMusic((s) => s.playing); // the record player's button follows the music
  // shortcuts for the selected piece: R turn, M pick up, Delete put away, Enter / Esc done
  useEffect(() => {
    if (!uid) return undefined;
    const onKey = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      const ui = useUI.getState();
      if (ui.placement || ui.menu || ui.panel || ui.selectedUid !== uid) return;
      const k = e.key.toLowerCase();
      if (k === 'r') { e.preventDefault(); rotateItem(uid, e.shiftKey ? -TURN_BIG : TURN_BIG); }
      else if (k === 'm') { e.preventDefault(); startMove(uid); }
      else if (k === 'delete' || k === 'backspace') { e.preventDefault(); putAway(uid); }
      else if (k === 'enter' || k === 'escape') { e.preventDefault(); ui.select(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [uid]);
  if (!p) return null;
  const item = furnitureById[p.itemId];
  const def = interactionFor(p.itemId);
  const on = def && isOn(p.uid, p.itemId, toggled);
  const use = () => {
    interact(p.uid);
    // walking off to sit or bounce: put the bar away
    if (def.kind === 'bounce' || def.kind === 'sit') useUI.getState().select(null);
  };
  const rotate = () => rotateItem(p.uid);
  const move = () => startMove(p.uid);
  const store = () => putAway(p.uid);
  return (
    <div className="toolbar" role="toolbar" aria-label={`${item.name} options`}>
      <span className="title">{item.name}</span>
      {def && <button className="btn btn-sm btn-rose" onClick={use}><Hand size={16} /> {actionLabel(def, on)}</button>}
      {def?.channels && on && <button className="btn btn-sm" onClick={() => interact(p.uid, { action: 'channel' })}><Tv size={16} /> Next channel</button>}
      {def?.fx === 'music' && <button className="btn btn-sm" onClick={() => useUI.getState().openPanel('music')}><Disc3 size={16} /> Choose music</button>}
      {def && <span className="toolbar-sep" />}
      <button className="btn btn-sm" onClick={move} title="Move (M, or just drag it)"><Move size={16} /> Move</button>
      {item.kind !== 'wall' && <button className="btn btn-sm" onClick={rotate} title="Rotate 45° (R, or click it again)"><RotateCw size={16} /> Rotate 45°</button>}
      <button className="btn btn-sm" onClick={store} title="Put away (Delete)"><PackageOpen size={16} /> Put away</button>
      <span className="toolbar-sep" />
      <button className="btn btn-sm btn-primary" onClick={() => useUI.getState().select(null)}><Check size={16} /> Done</button>
    </div>
  );
}

/** Top-left XP bar (Figma "XP Bar" 252:1152): the level in a star, a bar that fills, the numbers on it. */
function XpBar({ info }) {
  return (
    <div className="xpbar" data-tut="xp" role="group" aria-label={`Level ${info.level}: ${info.isMax ? 'max level' : `${info.pointsIntoLevel} of ${info.pointsForLevel} XP`}`}>
      <span className="xpbar-badge" aria-hidden><img src={ICONS.star} alt="" /><b>{info.level}</b></span>
      <span className="xpbar-track" role="progressbar" aria-valuemin={0} aria-valuemax={info.pointsForLevel || 1} aria-valuenow={info.pointsIntoLevel}>
        <span className="xpbar-fill" style={{ width: `${Math.max(info.progress > 0 ? 6 : 0, info.progress * 100)}%` }} />
        <span className="xpbar-text">
          <b>Level {info.level}</b>
          <span>{info.isMax ? 'Max level' : `${info.pointsIntoLevel} / ${info.pointsForLevel} XP`}</span>
        </span>
      </span>
    </div>
  );
}

/** "Your Room is Dirty!" (Figma 252:1082): clean it with the XP from your current level. */
function DirtyRoom() {
  const clutter = useGame((s) => s.clutter);
  const lifetime = useGame((s) => s.lifetimePoints);
  const info = levelInfo(lifetime);
  const close = () => useUI.getState().closeDirty();
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  const clean = () => {
    const r = useGame.getState().cleanRoom();
    if (r.ok) useUI.getState().toast(r.cost ? `Room cleaned ✨ · −${r.cost} XP. Level ${info.level} starts over.` : 'Room cleaned ✨');
    close();
  };
  if (!clutter.length) {
    return (
      <div className="dirty-layer" onClick={close}>
        <div className="dirty-card" role="dialog" aria-modal="true" aria-labelledby="dirty-title" onClick={(e) => e.stopPropagation()}>
          <button className="dirty-x" onClick={close} aria-label="Close"><X size={20} /></button>
          <h2 id="dirty-title">Your room is clean ✨</h2>
          <p>Nothing to tidy. Unintentional purchases make a mess; intentional ones keep your room cozy.</p>
          <button className="btn btn-primary" onClick={close}>Nice</button>
        </div>
      </div>
    );
  }
  return (
    <div className="dirty-layer" onClick={close}>
      <div className="dirty-card" role="dialog" aria-modal="true" aria-labelledby="dirty-title" onClick={(e) => e.stopPropagation()}>
        <button className="dirty-x" onClick={close} aria-label="Close"><X size={20} /></button>
        <h2 id="dirty-title">Your Room is Dirty!</h2>
        <p>Uh oh, your unintentional spending has created a bit of a mess in your room!</p>
        <p>That’s okay! Spend your XP to clean your room. You’ll start your current level over again.</p>
        <div className="dirty-cost">
          <span>Cost</span>
          <b>{info.pointsIntoLevel ? `−${info.pointsIntoLevel} XP` : 'Free'}</b>
          <span className="xs muted">You stay level {info.level}.</span>
        </div>
        <div className="dirty-actions">
          <button className="btn btn-ghost" onClick={close}>Not now</button>
          <button className="btn btn-primary" onClick={clean}><img src={ICONS.broom} alt="" className="btn-broom" /> Clean my room</button>
        </div>
      </div>
    </div>
  );
}
