// Temptations: now and then your in-game phone buzzes with a sale, a drop or a haul.
// Buy it, wishlist it (and decide again after a wait) or skip it. Afterwards Mimo
// names the sales trick it used. Plus the savings jar in the HUD.
import { useEffect, useRef, useState } from 'react';
import { X, Clock } from 'lucide-react';
import { useUI } from './uiStore.js';
import { useGame } from '../game/store.js';
import { offerById, nextDelay, pickOffer, readyWishes } from '../game/logic/loop.js';
import { TRICKS, TEMPT_POINTS, WISHLIST_WAIT_SEC, BUZZ_TIMEOUT_SEC } from '../config/loop.js';
import { sfx } from '../audio/engine.js';

const money = (n) => `$${Number(n).toFixed(2)}`;
const waitText = () => (WISHLIST_WAIT_SEC >= 60 ? `${Math.round(WISHLIST_WAIT_SEC / 60)} min` : `${WISHLIST_WAIT_SEC} s`);
const after = (r) => { if (r?.levels?.length) useUI.getState().queueLevelUps(r.levels); };

/** Decides when the phone buzzes (only while you're actually playing). */
export function TemptationDirector() {
  const pace = useUI((s) => s.temptPace);
  const first = useRef(true);
  useEffect(() => {
    let left = null;
    const id = setInterval(() => {
      const ui = useUI.getState();
      const g = useGame.getState();
      if (pace === 'off' || g.moveIn?.status === 'todo' || ui.moveInSummary) return;
      if (ui.menu || ui.panel || ui.sorting || ui.tempt || ui.placement || ui.tidyOpen || ui.levelUps.length || document.hidden) return;
      const ready = readyWishes(g.wishlist);
      if (ready.length) { // a wish that has waited long enough comes first
        ui.setTempt({ kind: 'wish', wishId: ready[0].id, phase: 'buzz', at: Date.now() });
        sfx('buzz');
        return;
      }
      if (left == null) left = nextDelay(pace, Math.random, first.current);
      left -= 1;
      if (left > 0) return;
      left = null;
      first.current = false;
      const offer = pickOffer(g.temptLog, Math.random, (g.wishlist || []).map((w) => w.offerId));
      ui.setTempt({ kind: 'offer', offerId: offer.id, phase: 'buzz', at: Date.now() });
      sfx('buzz');
    }, 1000);
    return () => clearInterval(id);
  }, [pace]);
  return null;
}

/** The notification that slides in, and the phone that opens from it. */
export function Temptation() {
  const t = useUI((s) => s.tempt);
  const wish = useGame((s) => (t?.kind === 'wish' ? s.wishlist?.find((w) => w.id === t.wishId) : null));
  const offer = t ? offerById[t.kind === 'wish' ? wish?.offerId : t.offerId] : null;
  useEffect(() => { if (t && !offer && t.phase !== 'reveal') useUI.getState().setTempt(null); }, [t, offer]);
  if (!t || (!offer && t.phase !== 'reveal')) return null;
  if (t.phase === 'buzz') return <Buzz t={t} offer={offer} wish={wish} />;
  return <Phone t={t} offer={offer || offerById[t.result?.offerId]} wish={wish} />;
}

function Buzz({ t, offer, wish }) {
  const ignore = () => {
    const ui = useUI.getState();
    ui.setTempt(null);
    if (t.kind === 'wish') { // ask again a bit later
      useGame.setState((s) => ({ wishlist: s.wishlist.map((w) => (w.id === t.wishId ? { ...w, readyAt: Date.now() + 60000 } : w)) }));
      return;
    }
    const r = useGame.getState().decideOffer(offer.id, 'ignore');
    ui.toast(`You ignored a ${offer.shop} notification · +${TEMPT_POINTS.ignore}. That’s a skill too.`, 3400);
    after(r);
  };
  useEffect(() => {
    const id = setTimeout(ignore, BUZZ_TIMEOUT_SEC * 1000);
    return () => clearTimeout(id);
  }, [t.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = () => { sfx('click'); useUI.getState().setTempt({ ...t, phase: 'open' }); };
  const isWish = t.kind === 'wish';
  return (
    <div className={`buzz ${isWish ? 'wish' : ''}`} role="alert">
      <button className="buzz-main" onClick={open}>
        <span className="buzz-app" aria-hidden>{isWish ? '⏳' : offer.emoji}</span>
        <span className="buzz-text">
          <span className="buzz-from">{isWish ? 'Mimo · wishlist' : offer.shop} <i>· now</i></span>
          <b>{isWish ? `Still want the ${offer.name.toLowerCase()}?` : offer.pitch}</b>
          <span>{isWish ? `You wished for it ${ago(wish.addedAt)}. Decide now.` : <>{offer.name} · {money(offer.price)}{offer.was > offer.price && <s> {money(offer.was)}</s>}</>}</span>
        </span>
      </button>
      <button className="buzz-x" onClick={ignore} aria-label="Ignore"><X size={16} /></button>
      <span className="buzz-timer" style={{ animationDuration: `${BUZZ_TIMEOUT_SEC}s` }} aria-hidden />
    </div>
  );
}

const ago = (at) => { const m = Math.round((Date.now() - at) / 60000); return m < 1 ? 'a moment ago' : `${m} min ago`; };

function Phone({ t, offer, wish }) {
  const close = () => useUI.getState().setTempt(null);
  const decide = (choice) => {
    const g = useGame.getState();
    const r = t.kind === 'wish' ? g.resolveWish(t.wishId, choice === 'buy') : g.decideOffer(offer.id, choice);
    if (!r) return close();
    sfx(choice === 'buy' ? 'plop' : choice === 'skip' || choice === 'letGo' ? 'coin' : 'pop');
    useUI.getState().setTempt({ ...t, phase: 'reveal', result: { choice, points: r.points, delivered: r.delivered, offerId: offer.id, price: wish?.price ?? offer.price } });
    after(r);
  };
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && t.phase === 'reveal') { e.stopPropagation(); close(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [t.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="loop-layer phone-layer">
      <div className="phone" role="dialog" aria-modal="true" aria-label={`${offer.shop}: ${offer.name}`}>
        <div className="phone-notch" aria-hidden />
        {t.phase === 'reveal' ? <Reveal t={t} offer={offer} onClose={close} />
          : t.kind === 'wish' ? <WishPage offer={offer} wish={wish} decide={decide} />
          : <ShopPage offer={offer} decide={decide} />}
      </div>
    </div>
  );
}

/** A shop page doing its best to sell to you. */
function ShopPage({ offer, decide }) {
  const off = offer.was > offer.price ? Math.round((1 - offer.price / offer.was) * 100) : 0;
  return (
    <div className="tshop">
      <header className="tshop-head"><b>{offer.shop}</b><span>🛒 1</span></header>
      <div className="tshop-photo" aria-hidden>{offer.emoji}{off > 0 && <span className="tshop-badge">−{off}%</span>}</div>
      <div className="tshop-info">
        <h3>{offer.name}</h3>
        <p className="tshop-price">{money(offer.price)}{off > 0 && <s>{money(offer.was)}</s>}</p>
        <TrickWidget offer={offer} />
      </div>
      <div className="tshop-actions">
        <button className="tshop-buy" onClick={() => decide('buy')}>Buy now · {money(offer.price)}</button>
        <button className="tshop-wish" onClick={() => decide('wish')}><Clock size={15} /> Add to wishlist · decide in {waitText()}</button>
        <button className="tshop-skip" onClick={() => decide('skip')}>Not today</button>
      </div>
    </div>
  );
}

/** The trick, the way shops really show it. */
function TrickWidget({ offer }) {
  const [sec, setSec] = useState(59);
  useEffect(() => {
    if (offer.trick !== 'countdown' && offer.trick !== 'drop') return undefined;
    const id = setInterval(() => setSec((s) => (s <= 1 ? 59 : s - 1)), 1000); // and it quietly starts again
    return () => clearInterval(id);
  }, [offer.trick]);
  const mmss = `0:${String(sec).padStart(2, '0')}`;
  switch (offer.trick) {
    case 'countdown': return <p className="trick urgent">⏰ Sale ends in <b>{mmss}</b></p>;
    case 'drop': return <p className="trick urgent">✨ Limited drop · gone in <b>{mmss}</b></p>;
    case 'scarcity': return <p className="trick urgent">🔥 Only <b>2 left</b> in your size!</p>;
    case 'social': return <p className="trick">👀 <b>{offer.pitch.match(/[\d,]+/)?.[0] || '1,204'}</b> people bought this {offer.pitch.includes('week') ? 'this week' : 'today'}</p>;
    case 'bnpl': return <p className="trick">or <b>4 payments of {money(offer.price / 4)}</b> with PayLatr. No fees if you pay on time!</p>;
    case 'anchor': return <p className="trick urgent">💥 Today only: <b>{offer.pitch}</b></p>;
    case 'bundle': return <p className="trick">🎀 <b>Buy 2, get 1 free.</b> Why stop at one?</p>;
    case 'shipping': return <p className="trick">🚚 Add <b>$18</b> more for FREE shipping<span className="ship-bar"><span /></span></p>;
    case 'influencer': return <p className="trick quote">{offer.pitch}<br /><span>{offer.shop} · 2.1M followers</span></p>;
    case 'cart': return <p className="trick">💭 You left this in your cart. <b>It misses you.</b></p>;
    default: return null;
  }
}

function WishPage({ offer, wish, decide }) {
  return (
    <div className="tshop wish-page">
      <header className="tshop-head"><b>Your wishlist</b><span>⏳</span></header>
      <div className="tshop-photo calm" aria-hidden>{offer.emoji}</div>
      <div className="tshop-info">
        <h3>{offer.name}</h3>
        <p className="tshop-price">{money(wish.price)}</p>
        <p className="trick calm">You put this on hold {ago(wish.addedAt)}, when {offer.shop} said “{offer.pitch}”. The sale is over. Do you still want it?</p>
      </div>
      <div className="tshop-actions">
        <button className="tshop-wish" onClick={() => decide('buy')}>Yes, I’d still use it · {money(wish.price)}</button>
        <button className="tshop-buy calm" onClick={() => decide('letGo')}>Not anymore</button>
      </div>
    </div>
  );
}

/** After the choice: what happened, and the trick behind the offer. */
function Reveal({ t, offer, onClose }) {
  const r = t.result || {};
  const trick = TRICKS[offer.trick];
  const fromWish = t.kind === 'wish';
  const line = {
    skip: <>You kept <b>{money(r.price)}</b> in your jar.</>,
    letGo: <>Most wants fade with a little time. <b>{money(r.price)}</b> back in your jar.</>,
    wish: <>It’s on your wishlist. Mimo will ask again in {waitText()}. <span className="muted">(In real life, try waiting a few days.)</span></>,
    buy: fromWish
      ? <>You waited and still wanted it. That’s a mindful buy: enjoy it. {r.delivered ? 'It’s on your floor.' : 'It’s waiting at the door.'}</>
      : <>{money(r.price)} spent. {r.delivered ? 'Your parcel is on the floor: sort it when it arrives.' : 'No floor space left, so it’s waiting at the door.'}</>,
  }[r.choice];
  return (
    <div className="reveal">
      <p className="reveal-points">{r.points > 0 ? `+${r.points} points` : 'No points this time'}</p>
      <p className="reveal-line">{line}</p>
      {!fromWish && trick && (
        <div className="reveal-trick">
          <p className="loop-kicker">Spot the trick</p>
          <h3>{trick.name}</h3>
          <p>{trick.explain}</p>
        </div>
      )}
      <button className="btn btn-primary loop-cta" autoFocus onClick={onClose}>Got it</button>
    </div>
  );
}

/** Savings jar in the HUD: what you didn't spend, what you did, and your wishlist. */
export function JarHud() {
  const jar = useGame((s) => s.jar || { saved: 0, spent: 0 });
  const wishlist = useGame((s) => s.wishlist || []);
  const status = useGame((s) => s.moveIn?.status);
  const pace = useUI((s) => s.temptPace);
  const [open, setOpen] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!open) return undefined;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [open]);
  if (status === 'todo') return null;
  return (
    <div className="jar-hud">
      <button className="jar-pill" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span aria-hidden>🫙</span> <b>${Math.round(jar.saved)}</b> saved{wishlist.length > 0 && <span className="jar-wish">⏳ {wishlist.length}</span>}
      </button>
      {open && (
        <div className="jar-pop" role="dialog" aria-label="Savings jar">
          <div className="jar-row"><span>Didn’t spend</span><b>{money(jar.saved)}</b></div>
          <div className="jar-row"><span>Spent on temptations</span><b>{money(jar.spent)}</b></div>
          <p className="xs muted" style={{ margin: '2px 0 8px' }}>Pretend money: it never touches your real bank.</p>
          {wishlist.length > 0 && <p className="jar-sub">Wishlist</p>}
          {wishlist.map((w) => {
            const o = offerById[w.offerId];
            const s = Math.max(0, Math.ceil((w.readyAt - Date.now()) / 1000));
            return (
              <div key={w.id} className="jar-wishrow">
                <span>{o?.emoji} {o?.name}</span>
                {s > 0 ? <span className="muted">ready in {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>
                  : <button className="btn btn-sm" onClick={() => { setOpen(false); useUI.getState().setTempt({ kind: 'wish', wishId: w.id, phase: 'open', at: Date.now() }); }}>Decide</button>}
              </div>
            );
          })}
          <p className="jar-sub">Temptations</p>
          <div className="seg" role="radiogroup" aria-label="How often temptations come">
            {[['often', 'Often'], ['sometimes', 'Sometimes'], ['off', 'Off']].map(([id, label]) => (
              <button key={id} role="radio" aria-checked={pace === id} className={pace === id ? 'on' : ''} onClick={() => useUI.getState().setTemptPace(id)}>{label}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
