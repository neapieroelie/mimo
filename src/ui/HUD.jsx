import { useEffect, useMemo, useState } from 'react';
import { Sparkles, RotateCw, RotateCcw, Move, PackageOpen, Check, X, Leaf, ChevronsUp, Eye, Hand, Tv, Pause, Disc3 } from 'lucide-react';
import { queueJump, actor } from '../scene/actorState.js';
import { Logo, ICONS } from './brand/Brand.jsx';
import { useGame } from '../game/store.js';
import { useUI } from './uiStore.js';
import { useMusic } from '../audio/music.js';
import { verbChoreFor, choreById } from '../game/logic/chores.js';
import { levelInfo, cleaningCost } from '../game/logic/progression.js';
import { conditionFor } from '../game/logic/clutter.js';
import { resolvePlacement, worldOf, TURN_STEP, TURN_BIG } from '../game/logic/placement.js';
import { furnitureById } from '../config/assets.js';
import { levelForPoints } from '../game/logic/progression.js';
import { roomById, ROOMS, HOUSE } from '../config/rooms.js';
import { houseRect, sharedWall } from '../game/logic/rooms.js';
import { headTo } from '../scene/travel.js';
import { doorwaysFor } from '../game/logic/rooms.js';
import { interact, useProps, isOn, doChoreAt } from '../scene/interact.js';
import { rotateItem, startMove, putAway } from './furnitureActions.js';
import { interactionFor, actionLabel } from '../config/interactions.js';

export default function HUD() {
  const lifetime = useGame((s) => s.lifetimePoints);
  const available = useGame((s) => s.availablePoints);
  const clutter = useGame((s) => s.clutter);
  const ui = useUI();
  const info = levelInfo(lifetime);
  const condition = conditionFor(clutter.length);
  const rubbish = clutter.filter((c) => !c.stuff).length; // things to sort have their own card
  const room = roomById[useGame((s) => s.currentRoom)];
  // once, after an old save got doors: say what was put away
  const doorwayNotice = useGame((s) => s.doorwayNotice);
  useEffect(() => {
    if (!doorwayNotice || ui.menu) return; // wait until the start menu is gone
    ui.toast(`The house was rearranged, so ${doorwayNotice} ${doorwayNotice === 1 ? 'item was' : 'items were'} put away. ${doorwayNotice === 1 ? 'It’s' : 'They’re'} still in your Catalogue.`, 6000);
    useGame.getState().clearDoorwayNotice();
  }, [doorwayNotice, ui.menu]); // eslint-disable-line react-hooks/exhaustive-deps
  const busy = ui.placement || ui.selectedUid || ui.tidyOpen || ui.menu;

  // Esc with nothing open pauses (looked at before other Esc handlers close things)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const u = useUI.getState();
      const mi = useGame.getState().moveIn;
      const busyNow = u.menu || u.panel || u.placement || u.selectedUid || u.tidyOpen || u.view === 'eyes' || u.levelUps.length || document.fullscreenElement
        || u.sorting || u.moveInSummary || u.onboarding || (u.tempt && u.tempt.phase !== 'buzz') || (mi?.status === 'todo' && !mi.introSeen);
      if (!busyNow) setTimeout(() => { const v = useUI.getState(); if (!v.menu && !v.panel) v.openMenu('settings'); }, 0);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  // menu shortcuts: J journal, C catalogue, ? help (press again to close)
  useEffect(() => {
    const PANELS = { j: 'journal', c: 'catalogue', '?': 'help' };
    const onKey = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const panel = PANELS[e.key.toLowerCase()];
      const u = useUI.getState();
      if (!panel || u.menu || u.placement || u.view === 'eyes' || u.levelUps.length) return;
      e.preventDefault();
      if (u.panel === panel) u.closePanel(); else if (!u.panel || panel === 'help') u.openPanel(panel);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (ui.view === 'eyes') return <EyesOverlay />;

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="hud-brand">
        <Logo height={76} className="hud-logo" />
        <div className="level-card" aria-label={`Level ${info.level}`}>
          <div className="level-badge" title="Your level"><div><small>Lvl</small><span className="xp">{info.level}</span></div></div>
          <div className="level-meta">
            <div className="level-row">
              <span className="points-chip xp" title="Mindful points you can use to tidy up">
                <Leaf size={16} aria-hidden /> {available} <span className="sr-only">points available</span>
              </span>
            </div>
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(info.progress * 100)} aria-label="Progress to next level">
              <span style={{ width: `${info.progress * 100}%` }} />
            </div>
            <div className="level-row xs muted">
              <span>{info.isMax ? 'Whole house unlocked' : `${info.toNext} pts to level ${info.level + 1}`}</span>
              <span className="level-total">{lifetime} total</span>
            </div>
          </div>
        </div>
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
      <HouseMap />
      <div className="room-state">
        <span className="room-dot" style={{ background: room.theme.accent }} aria-hidden />
        <strong>{room.name}</strong>{clutter.length > 0 && <> · {condition.label}</>}
      </div>

      {!busy && !ui.panel && (
        <>
          <nav className="hud-bottom" aria-label="Main">
            <button className="receipt-hud" onClick={() => ui.openPanel('journal')} aria-label="Journal: log receipts and write pages" title="Journal (J)">
              <img src={ICONS.receipt} alt="" /><span>journal</span>
            </button>
            <button className="cart-hud" onClick={() => ui.openPanel('catalogue')} aria-label="Catalogue" title="Catalogue">
              <span className="disc"><img src={ICONS.cart} alt="" /></span><span>catalogue</span>
            </button>
          </nav>
          {rubbish > 0 && (
            <button className="context-pill" onClick={() => ui.openTidy([])}>
              <span className="dot"><Sparkles size={18} aria-hidden /></span>
              Tidy up · {rubbish} {rubbish === 1 ? 'thing' : 'things'}
            </button>
          )}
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
      {ui.tidyOpen && !ui.placement && <TidyBar />}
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

function HouseMap() {
  const currentRoom = useGame((s) => s.currentRoom);
  const level = useGame((s) => levelForPoints(s.lifetimePoints));
  const k = 11; // px per metre
  const pad = 3;
  const rects = Object.fromEntries(ROOMS.map((r) => [r.id, houseRect(r.id)]));
  const W = Math.max(...Object.values(rects).map((r) => r.x1)) * k + pad * 2;
  const H = Math.max(...Object.values(rects).map((r) => r.z1)) * k + pad * 2;
  const X = (v) => pad + v * k;
  return (
    <nav className="house-map" aria-label="House map">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {ROOMS.map((r) => {
          const R = rects[r.id];
          const open = r.level <= level;
          const here = r.id === currentRoom;
          const [x, y, w, h] = [X(R.x0), X(R.z0), (R.x1 - R.x0) * k, (R.z1 - R.z0) * k];
          return (
            <g key={r.id} className={`hm-room ${open ? 'open' : 'locked'} ${here ? 'here' : ''}`} onClick={() => headTo(r.id)}
              role="button" tabIndex={0} aria-label={`${r.name}${here ? ' (you are here)' : open ? '' : ` (opens at level ${r.level})`}`}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); headTo(r.id); } }}>
              <title>{open ? r.name : `${r.name}: opens at level ${r.level}`}</title>
              <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={4} fill={open ? r.theme.accent : '#E9E3DA'} />
              <text x={x + w / 2} y={y + h / 2 + (here ? -3 : 1)} textAnchor="middle" dominantBaseline="middle">{open ? (SHORT[r.id] || r.name) : `Lv ${r.level}`}</text>
              {here && <circle cx={x + w / 2} cy={y + h / 2 + 9} r={3.2} className="hm-you" />}
            </g>
          );
        })}
        {HOUSE.doors.map(({ rooms: [a, b], at, open }) => {
          const sw = sharedWall(a, b);
          const R = rects[a];
          const vertical = sw.axis === 'z';
          const line = vertical ? (sw.wall === 'right' ? R.x1 : R.x0) : (sw.wall === 'front' ? R.z1 : R.z0);
          // open plan: the whole bar is a dashed opening; doors are little gaps
          if (open) {
            return vertical
              ? <line key={a + b} x1={X(line)} x2={X(line)} y1={X(open.from)} y2={X(at + 0.5)} className="hm-open" />
              : <line key={a + b} y1={X(line)} y2={X(line)} x1={X(open.from)} x2={X(at + 0.5)} className="hm-open" />;
          }
          return vertical
            ? <rect key={a + b} x={X(line) - 2.5} y={X(at) - 5} width={5} height={10} rx={1.5} className="hm-door" />
            : <rect key={a + b} x={X(at) - 5} y={X(line) - 2.5} width={10} height={5} rx={1.5} className="hm-door" />;
        })}
      </svg>
    </nav>
  );
}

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
      <button className="btn btn-sm btn-primary" onClick={confirm} disabled={!result.valid}><Check size={16} /> Place</button>
    </div>
  );
}

function SelectionBar() {
  const uid = useUI((s) => s.selectedUid);
  const p = useGame((s) => s.placed.find((x) => x.uid === uid));
  const toggled = useProps((s) => s.toggled);
  useMusic((s) => s.playing); // the record player's button follows the music
  const chores = useGame((s) => s.chores?.list || []);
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
  const verb = verbChoreFor(chores, p.itemId); // a to-do done here (Make the bed…)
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
      {verb && <button className="btn btn-sm btn-primary" onClick={() => doChoreAt(p.uid, verb.id)}>{choreById[verb.id].emoji} {choreById[verb.id].verb}</button>}
      {def && <span className="toolbar-sep" />}
      <button className="btn btn-sm" onClick={move} title="Move (M, or just drag it)"><Move size={16} /> Move</button>
      {item.kind !== 'wall' && <button className="btn btn-sm" onClick={rotate} title="Rotate 45° (R, or click it again)"><RotateCw size={16} /> Rotate 45°</button>}
      <button className="btn btn-sm" onClick={store} title="Put away (Delete)"><PackageOpen size={16} /> Put away</button>
      <span className="toolbar-sep" />
      <button className="btn btn-sm btn-primary" onClick={() => useUI.getState().select(null)}><Check size={16} /> Done</button>
    </div>
  );
}

function TidyBar() {
  const all = useGame((s) => s.clutter);
  const clutter = useMemo(() => all.filter((c) => !c.stuff), [all]); // things to sort have their own card
  const available = useGame((s) => s.availablePoints);
  const selected = useUI((s) => s.selectedClutter).filter((id) => clutter.some((c) => c.id === id));
  const [confirming, setConfirming] = useState(null); // { ids, cost, label }
  const pieces = clutter.filter((c) => selected.includes(c.id));
  const costSelected = cleaningCost(pieces, { all: pieces.length === clutter.length });
  const costAll = cleaningCost(clutter, { all: true });
  const short = (cost) => cost > available;

  const doClean = () => {
    const r = useGame.getState().cleanClutter(confirming.ids);
    if (r.ok) {
      useUI.getState().toast(`${confirming.label} · −${r.cost} points`);
      useUI.getState().closeTidy();
    } else {
      setConfirming(null);
    }
  };

  if (confirming) {
    return (
      <div className="toolbar" role="alertdialog" aria-label="Confirm tidy up" style={{ borderRadius: 24, flexDirection: 'column', alignItems: 'stretch', padding: 18, gap: 12, width: 400 }}>
        <h3>Tidy {confirming.ids.length === 1 ? 'this up' : `${confirming.ids.length} things`}?</h3>
        <div className="row between small"><span>Cost</span><strong>{confirming.cost} points</strong></div>
        <div className="row between small"><span>You’ll have left</span><strong>{available - confirming.cost} points</strong></div>
        <p className="xs muted">Your level and everything you’ve unlocked stay the same.</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-sm btn-ghost" onClick={() => setConfirming(null)}>Cancel</button>
          <button className="btn btn-sm btn-sage" onClick={doClean}><Sparkles size={16} /> Tidy up</button>
        </div>
      </div>
    );
  }

  const needed = selected.length ? costSelected : costAll;
  return (
    <div className="toolbar" role="dialog" aria-label="Tidy up" style={{ borderRadius: 24, flexDirection: 'column', alignItems: 'stretch', padding: 16, gap: 12, width: 420 }}>
      <div className="row between">
        <h3>Tidy up</h3>
        <button className="icon-btn ghost" onClick={() => useUI.getState().closeTidy()} aria-label="Close"><X size={18} /></button>
      </div>
      <p className="small muted">
        {selected.length
          ? `${selected.length} selected. Tap more clutter in the room to add it.`
          : 'Tap clutter in the room to pick what to tidy, or tidy everything at once.'}
      </p>
      <div className="row between small"><span>Points available</span><strong>{available}</strong></div>
      {short(needed) && (
        <div className="notice warn small">
          <span>
            You need {needed - available} more points. Each purchase you log and reflect on in your Journal can earn points,
            so your room can always recover.
          </span>
        </div>
      )}
      <div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {selected.length > 0 && selected.length < clutter.length && (
          <button className="btn btn-sm btn-rose" disabled={short(costSelected)} onClick={() => setConfirming({ ids: selected, cost: costSelected, label: 'Tidied' })}>
            Tidy selected · {costSelected} pts
          </button>
        )}
        <button className="btn btn-sm btn-sage" disabled={short(costAll)} onClick={() => setConfirming({ ids: clutter.map((c) => c.id), cost: costAll, label: 'Room tidied' })}>
          Tidy whole room · {costAll} pts
        </button>
      </div>
    </div>
  );
}
