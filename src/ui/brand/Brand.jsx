// Brand building blocks translated from Angel's Figma components
// (file "mockup" → page "Design" → UI Components / Style guide).
import logoUrl from '../../assets/brand/mimo-logo.svg';
import markUrl from '../../assets/brand/mimo-mark.svg';
import barcodeUrl from '../../assets/brand/barcode.svg';
import triangleUrl from '../../assets/brand/triangle.svg';
import gearUrl from '../../assets/brand/gear.svg';
import closeUrl from '../../assets/brand/close.svg';
import cartUrl from '../../assets/brand/cart.svg';
import receiptBtnUrl from '../../assets/brand/receipt-button.svg';
import muteUrl from '../../assets/brand/mute.svg';
import volumeUrl from '../../assets/brand/volume.svg';
import tabPlusUrl from '../../assets/brand/tab-plus.svg';
import xpStarUrl from '../../assets/brand/xp-star.svg';
import journalUrl from '../../assets/brand/journal.svg';
import broomUrl from '../../assets/brand/broom.svg';

export const ICONS = { logo: logoUrl, mark: markUrl, barcode: barcodeUrl, triangle: triangleUrl, gear: gearUrl, close: closeUrl, cart: cartUrl, receipt: receiptBtnUrl, mute: muteUrl, volume: volumeUrl, plus: tabPlusUrl, star: xpStarUrl, journal: journalUrl, broom: broomUrl };

/** Official logo lockup (team file mimo-logo.svg: mark + "mimo" + "mindful moments"). Aspect 321:179. */
export function Logo({ height = 40, className = '', label = 'mimo, mindful moments' }) {
  return <img className={`logo ${className}`} src={logoUrl} alt={label} height={height} width={Math.round(height * 321 / 179)} />;
}

/** Dashed rule (Figma lines: 1px Dark Cocoa, dash 4 / gap 4). Optional centred caption. */
export function Rule({ children }) {
  if (!children) return <hr className="rule" />;
  return <div className="rule-cap"><hr className="rule" /><span>{children}</span><hr className="rule" /></div>;
}

/** Receipt-style card (Figma "menu-2.5" / "settingsMenu"). */
export function ReceiptCard({ children, className = '', ...rest }) {
  return <div className={`receipt ${className}`} {...rest}>{children}</div>;
}

export function ReceiptHeader({ title }) {
  return (
    <header className="receipt-head">
      <div className="receipt-wordmark" aria-label="mimo">mimo</div>
      <Rule>mindful moments</Rule>
      {title && <><div className="receipt-title">{title}</div><Rule /></>}
    </header>
  );
}

export function ReceiptFooter({ barcode = true }) {
  return (
    <footer className="receipt-foot">
      <Rule />
      <p className="receipt-tagline">make room for what matters</p>
      <Rule />
      {barcode && <img className="receipt-barcode" src={barcodeUrl} alt="" width="217" height="38" />}
      <img className="receipt-mark" src={markUrl} alt="" width="33" height="33" />
    </footer>
  );
}

/** Figma "menu-options": 01  LABEL  ▶ — hover = SemiBold + Dark Cocoa + underline. */
export function MenuRow({ n, label, icon = 'triangle', onClick, disabled }) {
  return (
    <button className="menu-row" onClick={onClick} disabled={disabled}>
      <span className="menu-n">{String(n).padStart(2, '0')}</span>
      <span className="menu-label">{label}</span>
      <img className={`menu-icon ${icon}`} src={icon === 'gear' ? gearUrl : triangleUrl} alt="" />
    </button>
  );
}

/** Figma "Closebtn" (204:1762). */
export function CloseButton({ onClick, label = 'Close', className = '' }) {
  return (
    <button className={`close-btn ${className}`} onClick={onClick} aria-label={label} title={label}>
      <img src={closeUrl} alt="" width="22" height="22" />
    </button>
  );
}

/** Figma "Bool modal" tab markers. Steps before `active` flip to the left edge. */
function Tabs({ steps, active, reached, onSelect, single = false }) {
  const ai = steps.findIndex((s) => s.id === active);
  return steps.map((s, i) => {
    const side = !single && i < ai ? 'left' : 'right';
    const isActive = i === ai;
    const can = reached.includes(s.id);
    return (
      <button
        key={s.id}
        className={`tab-marker ${side} ${isActive ? 'active' : ''}`}
        style={{ '--i': i, background: `var(--${s.color})` }}
        onClick={() => can && onSelect(s.id)}
        disabled={!can}
        aria-current={isActive ? 'step' : undefined}
        aria-label={`${s.label}${isActive ? ' (current)' : can ? '' : ' (not yet)'}`}
        title={s.label}
      >
        {s.icon && <span className="tab-icon" aria-hidden>{typeof s.icon === 'string' ? <img src={s.icon} alt="" /> : s.icon}</span>}
        <span className="tab-text">{s.label}</span>
      </button>
    );
  });
}

/** Two-page notebook (Figma "Bool modal" 120:1403) with coloured tab markers. */
export function Notebook({ steps, active, reached, onSelect, left, right, footer, onClose, labelledBy }) {
  return (
    <div className="book" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <div className="book-back left" />
      <div className="book-back right" />
      <Tabs steps={steps} active={active} reached={reached} onSelect={onSelect} />
      <section className="book-page left">{left}</section>
      <section className="book-page right">
        <div className="book-page-body">{right}</div>
        {footer && <div className="book-foot">{footer}</div>}
      </section>
      {onClose && <CloseButton onClick={onClose} className="book-close" label="Close journal" />}
    </div>
  );
}

/** Single-page card with tab markers (Figma "shop modal" 120:1515). */
export function ShopCard({ steps, active, onSelect, children, header, onClose, labelledBy }) {
  return (
    <div className="shop" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <div className="book-back whole" />
      <Tabs steps={steps} active={active} reached={steps.map((s) => s.id)} onSelect={onSelect} single />
      <section className="shop-page">
        {header}
        <div className="shop-body">{children}</div>
      </section>
      {onClose && <CloseButton onClick={onClose} className="book-close" label="Close catalogue" />}
    </div>
  );
}
