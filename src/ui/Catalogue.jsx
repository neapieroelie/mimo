// Catalogue — Angel's "shop modal" (Figma 252:565): a two-page book with a tab
// per level (lvl 1 … lvl 5) down the side. Mimo is one room, so everything here
// is for the bedroom: each level is a set (furniture on the left page,
// accessories on the right). Nothing costs anything: sets unlock by level.
import { useEffect, useState } from 'react';
import { Lock, Check, Sparkles, Shirt } from 'lucide-react';
import { useGame, houseWhere } from '../game/store.js';
import { copiesOwned, copiesLeft } from '../game/logic/ownership.js';
import { BLURBS } from '../config/catalogue.js';
import { interactionFor } from '../config/interactions.js';
import { useUI } from './uiStore.js';
import { furnitureById, CLOTHING } from '../config/assets.js';
import { LEVELS } from '../config/progression.js';
import { ROOM } from '../config/room.js';
import { levelForPoints, unlockedAt, requiredLevel } from '../game/logic/progression.js';
import { thumbnailFor } from '../scene/thumbnails.js';
import { ShopCard, ICONS } from './brand/Brand.jsx';

export function Thumb({ file, thumb, alt, itemId }) {
  const [src, setSrc] = useState(thumb || null);
  useEffect(() => {
    let alive = true;
    if (!thumb) thumbnailFor(file, { itemId }).then((u) => alive && setSrc(u));
    return () => { alive = false; };
  }, [file, thumb, itemId]);
  return src ? <img src={src} alt={alt} /> : <div className="loader-dots" aria-label="Loading preview"><span /><span /><span /></div>;
}

const LEVEL_COLORS = ['rose-milk', 'honey-butter', 'soft-sage', 'morning-mist', 'lilac-haze'];
const ROOMS_IN_GAME = [{ id: 'bedroom', name: 'Bedroom' }]; // more rooms can join later

export default function Catalogue() {
  const tabId = useUI((s) => s.catalogueTab);
  const setTab = useUI((s) => s.setCatalogueTab);
  const lifetime = useGame((s) => s.lifetimePoints);
  const level = levelForPoints(lifetime);
  const unlocked = unlockedAt(level);
  const close = () => useUI.getState().closePanel();
  const tabs = [
    ...LEVELS.map((l, i) => ({
      id: `lvl${l.level}`, level: l, color: LEVEL_COLORS[i % LEVEL_COLORS.length],
      label: `Level ${l.level}: ${l.label}${level < l.level ? ' (locked)' : ''}`,
      icon: <span className="tab-lvl">{level < l.level ? <Lock size={11} aria-hidden /> : null}lvl {l.level}</span>,
    })),
    { id: 'clothing', color: 'warm-linen', label: 'Clothing', icon: <Shirt size={18} aria-hidden /> },
  ];
  // old tab ids (furniture, decor…) open on your current level
  const tab = tabs.find((t) => t.id === tabId) || tabs[Math.min(level, LEVELS.length) - 1];
  const [room, setRoom] = useState('bedroom');

  return (
    <div className="book-layer">
      <div className="scrim" onClick={close} />
      <ShopCard
        steps={tabs}
        active={tab.id}
        onSelect={setTab}
        onClose={close}
        labelledBy="cat-title"
        header={(
          <div className="shop-head cat-top">
            <img src={ICONS.cart} alt="" width="30" height="25" />
            <h2 id="cat-title">catalogue</h2>
            <div className="cat-chips" role="group" aria-label="Room">
              {ROOMS_IN_GAME.map((r) => (
                <button key={r.id} className={`cat-chip ${room === r.id ? 'on' : ''}`} aria-pressed={room === r.id} onClick={() => setRoom(r.id)}>{r.name}</button>
              ))}
            </div>
            <span className="xs muted cat-xp">Level {level} · {lifetime} XP</span>
          </div>
        )}
      >
        {tab.level && <LevelSet l={tab.level} level={level} lifetime={lifetime} unlocked={unlocked} />}
        {tab.id === 'clothing' && <ClothingTab unlocked={unlocked} />}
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

/** One level's set: furniture on the left page, accessories on the right. */
function LevelSet({ l, level, lifetime, unlocked }) {
  const { status } = useOwnership();
  const open = level >= l.level;
  const choose = (item) => {
    const st = status(item);
    if (st.kind === 'free') place(item);
    else if (st.kind === 'here') { useUI.getState().closePanel(); useUI.getState().select(st.uid); useUI.getState().toast(`Your ${item.name.toLowerCase()} is already in your room`); }
    else place(item, { fromRoom: st.roomId, fromUid: st.uid });
  };
  const page = (title, ids) => {
    const items = ids.map((id) => furnitureById[id]).filter(Boolean);
    return (
      <div className="cat-page">
        <div className="cat-page-head">
          <h3>{l.label} Set</h3>
          <span className="cat-lvl">lvl {l.level}</span>
        </div>
        <p className="cat-kind">{title} <span className="xs muted">· {items.length}</span></p>
        <div className="shop-grid cat-grid">
          {items.map((item) => <ItemCard key={item.id} item={item} level={level} isUnlocked={unlocked.furniture.has(item.id)} st={unlocked.furniture.has(item.id) ? status(item) : null} onChoose={choose} />)}
        </div>
      </div>
    );
  };
  return (
    <>
      <p className="cat-set-blurb small">
        {l.blurb}{' '}
        {!open && <span className="cat-locked-note"><Lock size={12} aria-hidden /> Unlocks at level {l.level}: {l.threshold - lifetime} XP to go</span>}
      </p>
      <div className="cat-spread">
        {page('Furniture', l.unlocks)}
        {page('Accessories', l.accessories || [])}
      </div>
    </>
  );
}

function ItemCard({ item, level, isUnlocked, st, onChoose }) {
  const use = interactionFor(item.id);
  const fresh = isUnlocked && requiredLevel(item.id) === level && level > 1 && st?.kind === 'free' && !st.out;
  const awayName = st?.kind === 'away' ? 'other room' : null;
  const label = !isUnlocked ? `, locked until level ${requiredLevel(item.id)}`
    : st.kind === 'free' ? ', place in your room'
    : st.kind === 'here' ? ', already in your room: show it'
    : `, in the ${awayName}: bring it here`;
  const meta = !isUnlocked ? `Unlocks at level ${requiredLevel(item.id)}`
    : st.kind === 'free' ? (st.owned > 1 ? `${st.left} of ${st.owned} to place` : 'Tap to place')
    : st.kind === 'here' ? 'Tap to find it'
    : 'Tap to bring it here';
  const verb = use && (use.kind === 'toggle' ? use.label[0] : use.label);
  return (
    <button className={`shop-cell cat-card ${isUnlocked ? '' : 'locked'} ${st && st.kind !== 'free' ? 'owned-out' : ''}`} onClick={() => isUnlocked && onChoose(item)} aria-disabled={!isUnlocked}
      aria-label={`${item.name}${label}`}>
      <div className="shop-tile"><Thumb file={item.file} thumb={item.thumb} itemId={item.id} alt="" /></div>
      {!isUnlocked && <span className="lock-tag"><Lock size={11} /> Lv {requiredLevel(item.id)}</span>}
      {fresh && <span className="lock-tag new-tag">New</span>}
      {st?.kind === 'here' && <span className="lock-tag placed-tag"><Check size={11} /> In your room</span>}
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
    </>
  );
}
