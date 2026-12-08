// Catalogue — Angel's "shop modal" (Figma 120:1515): one page, coloured tab
// markers down the side, a dashed-rule grid of 146px Warm Linen tiles.
// Nothing here costs anything: items unlock by level.
import { useEffect, useState } from 'react';
import { Lock, Check } from 'lucide-react';
import { useGame, houseWhere } from '../game/store.js';
import { copiesOwned, copiesLeft } from '../game/logic/ownership.js';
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
  { id: 'furniture', color: 'rose-milk', label: 'Furniture', kinds: ['floor'] },
  { id: 'decor', color: 'honey-butter', label: 'Decor', kinds: ['decor'] },
  { id: 'rugs', color: 'soft-sage', label: 'Rugs & walls', kinds: ['rug', 'wall'] },
  { id: 'clothing', color: 'morning-mist', label: 'Clothing' },
  { id: 'levels', color: 'lilac-haze', label: 'Levels' },
];

export default function Catalogue() {
  const tabId = useUI((s) => s.catalogueTab);
  const setTab = useUI((s) => s.setCatalogueTab);
  const lifetime = useGame((s) => s.lifetimePoints);
  const level = levelForPoints(lifetime);
  const unlocked = unlockedAt(level);
  const close = () => useUI.getState().closePanel();
  const tab = TABS.find((t) => t.id === tabId) || TABS[0];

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
            <p className="xs muted note">Nothing here costs anything. New sets unlock as you level up, and everything you’ve unlocked is yours to use.</p>
          </div>
        )}
      >
        {tab.kinds && <FurnitureTab kinds={tab.kinds} level={level} unlocked={unlocked} />}
        {tab.id === 'clothing' && <ClothingTab unlocked={unlocked} />}
        {tab.id === 'levels' && <LevelsTab level={level} lifetime={lifetime} />}
      </ShopCard>
    </div>
  );
}

function FurnitureTab({ kinds, level, unlocked }) {
  const placed = useGame((s) => s.placed);
  const roomData = useGame((s) => s.roomData);
  const currentRoom = useGame((s) => s.currentRoom);
  const where = houseWhere({ placed, roomData, currentRoom });
  const place = (item, from = {}) => useUI.getState().startPlacement({ mode: 'new', itemId: item.id, deg: 0, userDeg: 0, pos: [ROOM.cols / 2, ROOM.rows / 2], wall: item.kind === 'wall' ? 'back' : null, along: item.kind === 'wall' ? ROOM.cols / 2 : null, ...from });
  // you own one of each piece: if it's already out, find it here or bring it over from its room
  const status = (item) => {
    const spots = where[item.id] || [];
    const left = copiesLeft(item.id, where);
    if (left > 0) return { kind: 'free', left, owned: copiesOwned(item.id) };
    const here = spots.find((x) => x.roomId === currentRoom);
    if (here) return { kind: 'here', uid: here.uid };
    return { kind: 'away', ...spots[0] };
  };
  const choose = (item) => {
    const st = status(item);
    if (st.kind === 'free') place(item);
    else if (st.kind === 'here') { useUI.getState().closePanel(); useUI.getState().select(st.uid); useUI.getState().toast(`Your ${item.name.toLowerCase()} is already in this room`); }
    else place(item, { fromRoom: st.roomId, fromUid: st.uid });
  };
  const pick = (ids) => ids.map((id) => FURNITURE.find((f) => f.id === id)).filter((f) => f && kinds.includes(f.kind));
  const groups = LEVELS.flatMap((l) => [
    { key: `${l.level}-basics`, level: l.level, label: `${roomById[l.room]?.name ?? ''} basics`, items: pick(basicsFor(l)) },
    { key: `${l.level}-set`, level: l.level, label: l.label, items: pick(l.unlocks) },
  ]).filter((g) => g.items.length);
  return groups.map((g) => (
    <section key={g.key}>
      <div className="shop-section"><h3>{g.label}</h3><span className="xs muted">{level >= g.level ? 'Unlocked' : `Unlocks at level ${g.level}`}</span></div>
      <div className="shop-grid">
        {g.items.map((item) => {
          const isUnlocked = unlocked.furniture.has(item.id);
          const st = isUnlocked ? status(item) : null;
          const awayName = st?.kind === 'away' ? roomById[st.roomId]?.name : null;
          const label = !isUnlocked ? `, locked until level ${requiredLevel(item.id)}`
            : st.kind === 'free' ? ', place in this room'
            : st.kind === 'here' ? ', already in this room: show it'
            : `, in the ${awayName}: bring it here`;
          const meta = !isUnlocked ? FURNITURE_SETS[item.set]?.name
            : st.kind === 'free' ? (st.owned > 1 ? `${st.left} of ${st.owned} to place` : 'Ready to place')
            : st.kind === 'here' ? 'Tap to find it'
            : 'Tap to bring it here';
          return (
            <button key={item.id} className={`shop-cell ${isUnlocked ? '' : 'locked'} ${st && st.kind !== 'free' ? 'owned-out' : ''}`} onClick={() => isUnlocked && choose(item)} aria-disabled={!isUnlocked}
              aria-label={`${item.name}${label}`}>
              <div className="shop-tile"><Thumb file={item.file} thumb={item.thumb} alt="" /></div>
              {!isUnlocked && <span className="lock-tag"><Lock size={11} /> Lv {requiredLevel(item.id)}</span>}
              {st?.kind === 'here' && <span className="lock-tag placed-tag"><Check size={11} /> In this room</span>}
              {st?.kind === 'away' && <span className="lock-tag placed-tag away"><Check size={11} /> In the {awayName}</span>}
              <span className="shop-name">{item.name}</span>
              <span className="shop-meta">{meta}</span>
            </button>
          );
        })}
      </div>
    </section>
  ));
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
