// Catalogue — Angel's "shop modal" (Figma 120:1515): one page, coloured tab
// markers down the side, a dashed-rule grid of 146px Warm Linen tiles.
// Nothing here costs anything: items unlock by level.
import { useEffect, useState } from 'react';
import { Lock, Check, Search, X, Shuffle, Sparkles } from 'lucide-react';
import { useGame, houseWhere } from '../game/store.js';
import { copiesOwned, copiesLeft } from '../game/logic/ownership.js';
import { COLLECTIONS, ROOM_OF, BLURBS, ROOMS_FILTER } from '../config/catalogue.js';
import { interactionFor } from '../config/interactions.js';
import { useUI } from './uiStore.js';
import { FURNITURE, FURNITURE_SETS, CLOTHING } from '../config/assets.js';
import { LEVELS } from '../config/progression.js';
import { basicsFor } from '../game/logic/progression.js';
import { roomById } from '../config/rooms.js';
import { ROOM } from '../config/room.js';
import { levelForPoints, unlockedAt, requiredLevel } from '../game/logic/progression.js';
import { thumbnailFor } from '../scene/thumbnails.js';
import { ShopCard, ICONS } from './brand/Brand.jsx';

export function Thumb({ file, thumb, alt }) {
  const [src, setSrc] = useState(thumb || null);
  useEffect(() => {
    let alive = true;
    if (!thumb) thumbnailFor(file).then((u) => alive && setSrc(u));
    return () => { alive = false; };
  }, [file, thumb]);
  return src ? <img src={src} alt={alt} /> : <div className="loader-dots" aria-label="Loading preview"><span /><span /><span /></div>;
}

const TABS = [
  { id: 'furniture', color: 'rose-milk', label: 'Furniture', test: (f) => f.kind === 'floor' && !f.plant },
  { id: 'plants', color: 'soft-sage', label: 'Plants', test: (f) => !!f.plant || f.id === 'set02_potted_plant' },
  { id: 'decor', color: 'honey-butter', label: 'Decor', test: (f) => f.kind === 'decor' && !f.plant && f.id !== 'set02_potted_plant' },
  { id: 'walls', color: 'morning-mist', label: 'Walls & rugs', test: (f) => (f.kind === 'wall' || f.kind === 'rug') && !f.plant },
  { id: 'clothing', color: 'lilac-haze', label: 'Clothing' },
  { id: 'collections', color: 'warm-linen', label: 'Collections' },
];
const ITEM_TABS = TABS.filter((t) => t.test);
const tabOf = (item) => ITEM_TABS.find((t) => t.test(item))?.id;
const roomOf = (item) => item.room || ROOM_OF[item.id] || null;

export default function Catalogue() {
  const tabId = useUI((s) => s.catalogueTab);
  const setTab = useUI((s) => s.setCatalogueTab);
  const lifetime = useGame((s) => s.lifetimePoints);
  const level = levelForPoints(lifetime);
  const unlocked = unlockedAt(level);
  const close = () => useUI.getState().closePanel();
  const tab = TABS.find((t) => t.id === tabId) || TABS[0];
  const [query, setQuery] = useState('');
  const [room, setRoom] = useState('all');

  return (
    <div className="book-layer">
      <div className="scrim" onClick={close} />
      <ShopCard
        steps={TABS}
        active={tab.id}
        onSelect={setTab}
        onClose={close}
        labelledBy="cat-title"
        header={(
          <div className="shop-head">
            <img src={ICONS.cart} alt="" width="30" height="25" />
            <h2 id="cat-title">catalogue</h2>
            <span className="page-kicker" style={{ fontSize: 14 }}>· {tab.label.toLowerCase()}</span>
            <p className="xs muted note">Nothing here costs anything. New pieces unlock as you level up, and you have one of each: put something away to use it somewhere else.</p>
            {tab.test && (
              <div className="cat-tools">
                <label className="cat-search">
                  <Search size={15} aria-hidden />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find something…" aria-label="Search the catalogue" />
                  {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>}
                </label>
                <div className="cat-chips" role="group" aria-label="Room">
                  {ROOMS_FILTER.map((r) => (
                    <button key={r.id} className={`cat-chip ${room === r.id ? 'on' : ''}`} aria-pressed={room === r.id} onClick={() => setRoom(r.id)}>{r.name}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      >
        {tab.test && <FurnitureTab tab={tab} level={level} unlocked={unlocked} query={query} room={room} />}
        {tab.id === 'clothing' && <ClothingTab unlocked={unlocked} />}
        {tab.id === 'collections' && <CollectionsTab level={level} lifetime={lifetime} unlocked={unlocked} onOpen={(id) => { setRoom('all'); setQuery(''); setTab(id); }} />}
      </ShopCard>
    </div>
  );
}

/** Where your pieces are, and what tapping one does. */
function useOwnership() {
  const placed = useGame((s) => s.placed);
  const roomData = useGame((s) => s.roomData);
  const currentRoom = useGame((s) => s.currentRoom);
  const where = houseWhere({ placed, roomData, currentRoom });
  const status = (item) => {
    const spots = where[item.id] || [];
    const left = copiesLeft(item.id, where);
    if (left > 0) return { kind: 'free', left, owned: copiesOwned(item.id), out: spots.length };
    const here = spots.find((x) => x.roomId === currentRoom);
    if (here) return { kind: 'here', uid: here.uid };
    return { kind: 'away', ...spots[0] };
  };
  return { where, status };
}

const place = (item, from = {}) => useUI.getState().startPlacement({ mode: 'new', itemId: item.id, deg: 0, userDeg: 0, pos: [ROOM.cols / 2, ROOM.rows / 2], wall: item.kind === 'wall' ? 'back' : null, along: item.kind === 'wall' ? ROOM.cols / 2 : null, ...from });

function FurnitureTab({ tab, level, unlocked, query, room }) {
  const { status } = useOwnership();
  const choose = (item) => {
    const st = status(item);
    if (st.kind === 'free') place(item);
    else if (st.kind === 'here') { useUI.getState().closePanel(); useUI.getState().select(st.uid); useUI.getState().toast(`Your ${item.name.toLowerCase()} is already in this room`); }
    else place(item, { fromRoom: st.roomId, fromUid: st.uid });
  };
  const q = query.trim().toLowerCase();
  const items = FURNITURE.filter((f) => tab.test(f))
    .filter((f) => room === 'all' || roomOf(f) === room)
    .filter((f) => !q || `${f.name} ${BLURBS[f.id] || ''} ${COLLECTIONS[f.set]?.name || ''}`.toLowerCase().includes(q));
  const surprise = () => {
    const pool = items.filter((f) => unlocked.furniture.has(f.id) && status(f).kind === 'free');
    if (!pool.length) { useUI.getState().toast('Nothing left to place here: try another tab or room'); return; }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    useUI.getState().toast(`How about the ${pick.name.toLowerCase()}?`);
    place(pick);
  };
  const groups = Object.keys(COLLECTIONS)
    .map((id) => ({ id, ...COLLECTIONS[id], items: items.filter((f) => f.set === id) }))
    .filter((g) => g.items.length)
    .map((g) => ({ ...g, items: [...g.items].sort((a, b) => requiredLevel(a.id) - requiredLevel(b.id)) }));
  if (!groups.length) return <p className="cat-empty">Nothing here{q ? ` for “${query.trim()}”` : ''}{room !== 'all' ? ' in this room' : ''} yet. Try another room or tab.</p>;
  return (
    <>
      <div className="cat-surprise-row">
        <span className="xs muted">{items.filter((f) => unlocked.furniture.has(f.id)).length} of {items.length} unlocked</span>
        <button className="btn btn-sm cat-surprise" onClick={surprise}><Shuffle size={15} /> Surprise me</button>
      </div>
      {groups.map((g) => {
        const open = g.items.filter((f) => unlocked.furniture.has(f.id));
        const out = g.items.filter((f) => status(f).kind !== 'free' || status(f).out > 0).length;
        return (
          <section key={g.id} className="cat-group" style={{ '--accent': `var(--${g.color})` }}>
            <div className="shop-section cat-head">
              <div>
                <h3>{g.name}</h3>
                <p className="xs muted">{g.blurb}</p>
              </div>
              <div className="cat-progress" title={`${out} of ${g.items.length} out in your home`}>
                <span className="xs muted">{open.length < g.items.length ? `${open.length}/${g.items.length} unlocked · ` : ''}{out}/{g.items.length} in your home</span>
                <span className="bar"><span style={{ width: `${(out / g.items.length) * 100}%` }} /></span>
              </div>
            </div>
            <div className="shop-grid">
              {g.items.map((item) => <ItemCard key={item.id} item={item} level={level} isUnlocked={unlocked.furniture.has(item.id)} st={unlocked.furniture.has(item.id) ? status(item) : null} onChoose={choose} />)}
            </div>
          </section>
        );
      })}
    </>
  );
}

function ItemCard({ item, level, isUnlocked, st, onChoose }) {
  const use = interactionFor(item.id);
  const fresh = isUnlocked && requiredLevel(item.id) === level && level > 1 && st?.kind === 'free' && !st.out;
  const awayName = st?.kind === 'away' ? roomById[st.roomId]?.name : null;
  const label = !isUnlocked ? `, locked until level ${requiredLevel(item.id)}`
    : st.kind === 'free' ? ', place in this room'
    : st.kind === 'here' ? ', already in this room: show it'
    : `, in the ${awayName}: bring it here`;
  const meta = !isUnlocked ? `Unlocks at level ${requiredLevel(item.id)}`
    : st.kind === 'free' ? (st.owned > 1 ? `${st.left} of ${st.owned} to place` : 'Tap to place')
    : st.kind === 'here' ? 'Tap to find it'
    : 'Tap to bring it here';
  const verb = use && (use.kind === 'toggle' ? use.label[0] : use.label);
  return (
    <button className={`shop-cell cat-card ${isUnlocked ? '' : 'locked'} ${st && st.kind !== 'free' ? 'owned-out' : ''}`} onClick={() => isUnlocked && onChoose(item)} aria-disabled={!isUnlocked}
      aria-label={`${item.name}${label}`}>
      <div className="shop-tile"><Thumb file={item.file} thumb={item.thumb} alt="" /></div>
      {!isUnlocked && <span className="lock-tag"><Lock size={11} /> Lv {requiredLevel(item.id)}</span>}
      {fresh && <span className="lock-tag new-tag">New</span>}
      {st?.kind === 'here' && <span className="lock-tag placed-tag"><Check size={11} /> In this room</span>}
      {st?.kind === 'away' && <span className="lock-tag placed-tag away"><Check size={11} /> In the {awayName}</span>}
      {verb && <span className="use-tag" title={`You can: ${verb.toLowerCase()}`}><Sparkles size={12} aria-hidden /><span className="sr-only">Interactive: {verb}</span></span>}
      <span className="shop-name">{item.name}</span>
      {BLURBS[item.id] && <span className="cat-blurb">{BLURBS[item.id]}</span>}
      <span className="shop-meta">{meta}</span>
    </button>
  );
}

function ClothingTab({ unlocked }) {
  const outfit = useGame((s) => s.outfit);
  return (
    <>
      {['top', 'bottom', 'shoes'].map((slot) => (
        <section key={slot}>
          <div className="shop-section"><h3>{slot === 'shoes' ? 'shoes' : `${slot}s`}</h3></div>
          <div className="shop-grid">
            {CLOTHING.filter((c) => c.slot === slot).map((c) => {
              const isUnlocked = unlocked.clothing.has(c.id);
              const worn = outfit[slot] === c.id;
              return (
                <button key={c.id} className={`shop-cell ${isUnlocked ? '' : 'locked'} ${worn ? 'equipped' : ''}`}
                  onClick={() => { if (!isUnlocked) return; if (worn) useGame.getState().unequip(slot); else useGame.getState().equip(c.id); }}
                  aria-pressed={worn}
                  aria-label={`${c.name}${isUnlocked ? (worn ? ', wearing — tap to take off' : ', tap to wear') : `, locked until level ${requiredLevel(c.id)}`}`}>
                  <div className="shop-tile"><Thumb file={c.file} thumb={c.thumb} alt="" /></div>
                  {!isUnlocked && <span className="lock-tag"><Lock size={11} /> Lv {requiredLevel(c.id)}</span>}
                  {worn && <span className="lock-tag" style={{ background: 'var(--soft-sage)' }}><Check size={11} /> Wearing</span>}
                  <span className="shop-name">{c.name}</span>
                  <span className="shop-meta">{isUnlocked ? (worn ? 'tap to take off' : 'tap to wear') : 'locked'}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <p className="xs muted" style={{ marginTop: 16 }}>Accessories: none supplied yet.</p>
    </>
  );
}

function CollectionsTab({ level, lifetime, unlocked, onOpen }) {
  const { status } = useOwnership();
  const cols = Object.entries(COLLECTIONS).map(([id, c]) => {
    const items = FURNITURE.filter((f) => f.set === id);
    const open = items.filter((f) => unlocked.furniture.has(f.id)).length;
    const out = items.filter((f) => { const st = status(f); return st.kind !== 'free' || st.out > 0; }).length;
    return { id, ...c, items, open, out };
  }).filter((c) => c.items.length);
  return (
    <>
      <p className="small muted" style={{ margin: '8px 0 12px' }}>Everything you can collect, by theme. Tap one to browse it.</p>
      <div className="col-grid">
        {cols.map((c) => (
          <button key={c.id} className="col-card" style={{ '--accent': `var(--${c.color})` }} onClick={() => onOpen(tabOf(c.items[0]) || 'furniture')}>
            <div className="col-thumbs">{c.items.slice(0, 4).map((f) => <span key={f.id} className={unlocked.furniture.has(f.id) ? '' : 'locked'}><Thumb file={f.file} thumb={f.thumb} alt="" /></span>)}</div>
            <b>{c.name}</b>
            <span className="xs muted">{c.blurb}</span>
            <span className="bar"><span style={{ width: `${(c.out / c.items.length) * 100}%` }} /></span>
            <span className="xs">{c.out}/{c.items.length} in your home{c.open < c.items.length ? ` · ${c.items.length - c.open} still locked` : ''}</span>
          </button>
        ))}
      </div>
      <h3 style={{ margin: '22px 0 6px' }}>Levels</h3>
      <LevelsTab level={level} lifetime={lifetime} />
    </>
  );
}

function LevelsTab({ level, lifetime }) {
  return (
    <div className="stack" style={{ gap: 0, maxWidth: 560 }}>
      <p className="small muted" style={{ margin: '8px 0 12px' }}>What each level unlocks. You have {lifetime} lifetime points.</p>
      {LEVELS.map((l) => (
        <div key={l.level} className="history-row" style={{ cursor: 'default' }}>
          <span className="xp" style={{ width: 54 }}>Lv {l.level}</span>
          <span className="grow"><strong>{l.label}</strong><span className="xs muted" style={{ display: 'block' }}>{[l.room && `${roomById[l.room].name}${l.level > 1 ? ' (new room)' : ''}`, (l.unlocks.length + basicsFor(l).length) && `${l.unlocks.length + basicsFor(l).length} furniture`, l.clothing?.length && `${l.clothing.length} clothing`, `${l.threshold} pts`].filter(Boolean).join(' · ')}</span></span>
          {level >= l.level ? <span className="chip intentional"><Check size={12} /> unlocked</span> : <span className="chip"><Lock size={12} /> {l.threshold - lifetime} to go</span>}
        </div>
      ))}
    </div>
  );
}
