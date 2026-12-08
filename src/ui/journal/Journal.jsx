// Journal — Angel's "Bool modal" notebook (Figma 120:1403, screen "Recpt Bool").
// Five coloured tab markers are the steps; finished steps flip to the left edge.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  Camera, PenLine, Plus, Trash2, Mic, MicOff, Sparkles, Leaf, Package, ImageUp,
  AlertCircle, RefreshCw, CheckCircle2, HelpCircle, ShieldCheck, MessageCircle,
  BookOpen, Receipt, NotebookPen, Library, ChevronRight, Pencil, Check, Heart, X,
} from 'lucide-react';
import { PROMPTS, MOODS, promptOfTheDay, MATTERS, WORKING_ON } from '../../config/journal.js';
import { useGame } from '../../game/store.js';
import { useUI } from '../uiStore.js';
import { PURCHASE_CATEGORIES } from '../../config/progression.js';
import { readReceipt, assessPurchase, historyForAI, profileForAI } from '../../ai/client.js';
import { normalizeReceipt, normalizeItem, receiptFingerprint, hashBytes, itemsTotal, formatMoney, todayLocal, moneyText, parseMoney } from '../../game/logic/receipts.js';
import { pointsForAssessment } from '../../game/logic/progression.js';
import { useVoice, micExplained, setMicExplained } from './useVoice.js';
import { Notebook, Rule } from '../brand/Brand.jsx';

// The coloured tab markers are the journal's sections.
const SECTIONS = [
  { id: 'contents', color: 'warm-linen', label: 'Contents' },
  { id: 'receipt', color: 'rose-milk', label: 'Log a receipt' },
  { id: 'write', color: 'soft-sage', label: 'Write a page' },
  { id: 'pages', color: 'honey-butter', label: 'My pages' },
  { id: 'history', color: 'lilac-haze', label: 'Past receipts' },
  { id: 'me', color: 'morning-mist', label: 'About me' },
];
// Logging a receipt has four steps, shown as a little bar at the top of the page.
const FLOW = [
  { id: 'add', label: 'Add' },
  { id: 'review', label: 'Check' },
  { id: 'reflect', label: 'Why' },
  { id: 'feedback', label: 'Mimo’s thoughts' },
];
const STEP_OF = {
  home: 'add', camera: 'add', processing: 'add', 'scan-failed': 'add', duplicate: 'add',
  review: 'review', reflect: 'reflect', assessing: 'feedback', assessment: 'feedback', result: 'feedback',
};
const SECTION_OF = (view) => (STEP_OF[view] ? 'receipt' : { contents: 'contents', write: 'write', pages: 'pages', history: 'history', entry: 'history', me: 'me' }[view] || 'contents');
const VERDICT = {
  intentional: { label: 'Intentional', icon: CheckCircle2 },
  excess: { label: 'Excess spending', icon: Package },
  unclear: { label: 'Needs a bit more context', icon: HelpCircle },
};
const catLabel = (id) => PURCHASE_CATEGORIES.find((c) => c.id === id)?.label || 'Other';
const blankReceipt = () => ({ store: '', date: todayLocal(), currency: 'CAD', total: 0, items: [normalizeItem({ name: '', category: 'other' })] });

function useNarrow() {
  const q = '(max-width: 760px)';
  const [narrow, setNarrow] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}

export default function Journal() {
  const j = useUI((s) => s.journal);
  const set = useUI((s) => s.setJournal);
  const narrow = useNarrow();
  const close = () => useUI.getState().closePanel();
  const section = SECTION_OF(j.view);
  const busy = j.view === 'processing' || j.view === 'assessing';
  // tabs: jump between sections; a receipt in progress waits where you left it
  const go = (id) => {
    if (busy) return;
    const leaving = STEP_OF[j.view] ? { flowView: j.view } : {};
    const view = id === 'receipt' ? (j.result ? 'home' : j.flowView || 'home') : { contents: 'contents', write: 'write', pages: 'pages', history: 'history', me: 'me' }[id];
    set({ ...leaving, view });
  };

  const View = VIEWS[j.view] || VIEWS.contents;
  const book = { steps: SECTIONS, active: section, reached: busy ? [section] : SECTIONS.map((x) => x.id), onSelect: go, onClose: close, labelledBy: 'journal-title', narrow, flow: !!STEP_OF[j.view] };

  return (
    <div className="book-layer">
      <div className="scrim" onClick={close} />
      <BookCtx.Provider value={book}><View /></BookCtx.Provider>
    </div>
  );
}

const BookCtx = createContext(null);
/** Each view returns {left, right, footer}; this wraps it as its own component so hooks stay stable. */
function asView(fn) {
  return function JournalView() {
    const { narrow, flow, ...nb } = useContext(BookCtx);
    const out = fn();
    const left = flow ? <><FlowSteps />{out.left}</> : out.left;
    return (
      <Notebook
        {...nb}
        left={narrow ? null : left}
        right={narrow ? <>{left}<div style={{ height: 20 }} />{out.right}</> : out.right}
        footer={out.footer}
      />
    );
  };
}

/* ── Shared bits ─────────────────────────────────────── */
function PageTitle({ kicker, children, id = 'journal-title' }) {
  return (
    <div className="page-title">
      {kicker && <span className="page-kicker">{kicker}</span>}
      <h2 id={id}>{children}</h2>
      <Rule />
    </div>
  );
}

function Loading({ text }) {
  return (
    <div className="loader" style={{ height: '100%', alignContent: 'center' }}>
      <div className="loader-dots" aria-hidden><span /><span /><span /></div>
      <p className="muted">{text}</p>
    </div>
  );
}

function DemoNotice({ compact }) {
  const live = useUI((s) => s.aiStatus.live);
  if (live) return null;
  return (
    <div className="notice demo small" role="note">
      <Sparkles size={18} aria-hidden style={{ flex: 'none' }} />
      <span>
        <strong>Demo mode, simulated AI.</strong>{' '}
        {compact ? 'No AI service is connected.' : 'No AI service is connected, so receipt reading uses sample data and feedback comes from simple keyword rules. Add an API key on the server for real AI.'}
      </span>
    </div>
  );
}

const HistoryComp = asView(HistoryView);
const VIEWS = {
  contents: asView(ContentsView),
  write: asView(WriteView),
  pages: asView(PagesView),
  me: asView(AboutMeView),
  home: asView(HomeView),
  camera: asView(CameraView),
  processing: asView(ProcessingView),
  'scan-failed': asView(ScanFailedView),
  duplicate: asView(DuplicateView),
  review: asView(ReviewView),
  reflect: asView(ReflectView),
  assessing: asView(AssessingView),
  assessment: asView(AssessmentView),
  result: asView(ResultView),
  history: HistoryComp,
  entry: HistoryComp,
};

/* ── 1. Add a receipt (rose) — Figma "Recpt Bool" ────── */
function HomeView() {
  const set = useUI((s) => s.setJournal);
  const fileRef = useRef();
  const [drag, setDrag] = useState(false);
  const startManual = () => set({
    view: 'review', source: 'manual', preview: null, imageHash: null, scanNote: null, scanMode: null,
    receipt: blankReceipt(), assessment: null, assessError: null, sharedReflection: false, fingerprint: null, result: null,
  });
  const pick = (f) => { if (f) processImage(f, 'upload'); };
  return {
    left: (
      <>
        <PageTitle kicker="log a receipt">Upload receipt</PageTitle>
        <p className="muted" style={{ marginBottom: 18 }}>Log something you bought in real life, then take a moment to think about why.</p>
        <button
          className={`dropzone ${drag ? 'drag' : ''}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
        >
          <ImageUp size={28} aria-hidden />
          <strong>Upload photo</strong>
          <span className="xs muted">or drop a receipt image here</span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; pick(f); }} />
        <div className="rule-cap" style={{ margin: '18px 0' }}><hr className="rule" /><span style={{ fontSize: 12 }}>or</span><hr className="rule" /></div>
        <button className="btn btn-block" onClick={startManual}><PenLine size={18} /> Enter manually</button>
        <p className="xs muted row" style={{ gap: 6, marginTop: 18 }}><ShieldCheck size={14} /> Receipt photos aren’t saved. Mimo keeps only the store, date, items and prices.</p>
      </>
    ),
    right: (
      <div style={{ display: 'grid', justifyItems: 'center', alignContent: 'center', gap: 18, minHeight: '100%', textAlign: 'center' }}>
        <button className="shutter" onClick={() => set({ view: 'camera' })} aria-label="Scan receipt with camera">
          <Camera size={44} color="#FFFDF8" aria-hidden />
        </button>
        <div>
          <h3>Scan receipt</h3>
          <p className="small muted">Use your camera to photograph a paper receipt.</p>
        </div>
        <div style={{ maxWidth: 360 }}><DemoNotice /></div>
      </div>
    ),
  };
}

/** Shared by camera + upload: hash → AI read → review. */
async function processImage(file, source) {
  const ui = useUI.getState();
  const preview = URL.createObjectURL(file);
  ui.setJournal({ view: 'processing', source, preview, receipt: null, assessment: null, assessError: null, sharedReflection: false, scanNote: null, scanMode: null, fingerprint: null, result: null });
  try {
    const imageHash = await hashBytes(await file.arrayBuffer());
    const dup = useGame.getState().isDuplicate({ imageHash });
    if (dup) {
      ui.setJournal({ view: 'duplicate', imageHash, duplicateOf: dup.id || null });
      return;
    }
    const res = await readReceipt(file);
    if (!res.readable || !res.items?.length) {
      ui.setJournal({ view: 'scan-failed', scanNote: res.issue || 'I couldn’t find any items on that image.', imageHash });
      return;
    }
    ui.setJournal({ view: 'review', imageHash, receipt: normalizeReceipt(res), scanNote: res.issue || null, scanMode: res.mode });
  } catch (e) {
    ui.setJournal({ view: 'scan-failed', scanNote: e.message || 'Something went wrong reading the receipt.' });
  }
}

function CameraView() {
  const [state, setState] = useState('ask'); // ask | starting | live | denied
  const video = useRef();
  const stream = useRef();
  const fallbackRef = useRef();
  const supported = !!navigator.mediaDevices?.getUserMedia;
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  const start = async () => {
    setState('starting');
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      video.current.srcObject = stream.current;
      await video.current.play();
      setState('live');
    } catch {
      setState('denied');
    }
  };
  const capture = () => {
    const v = video.current;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    stream.current?.getTracks().forEach((t) => t.stop());
    c.toBlob((blob) => blob && processImage(new File([blob], 'receipt.jpg', { type: 'image/jpeg' }), 'camera'), 'image/jpeg', 0.9);
  };
  const back = () => useUI.getState().setJournal({ view: 'home' });

  return {
    left: (
      <>
        <PageTitle kicker="log a receipt">Scan receipt</PageTitle>
        {state === 'denied'
          ? <div className="notice bad small"><AlertCircle size={18} style={{ flex: 'none' }} /><span>Camera access wasn’t allowed. You can upload a photo or enter the purchase by hand instead.</span></div>
          : <p className="muted">Mimo would like to use your camera, only to photograph your receipt. The photo is read once and then thrown away. Your browser will ask you to confirm.</p>}
        {!supported && <div className="notice warn small" style={{ marginTop: 12 }}>This browser can’t open the camera here. Use your phone’s camera app instead.</div>}
        <p className="small muted" style={{ marginTop: 16 }}>Tip: lay the receipt flat in good light, with the whole thing in the frame.</p>
      </>
    ),
    right: (
      <>
        <div className="camera-box" style={{ display: state === 'live' || state === 'starting' ? 'block' : 'none' }}>
          <video ref={video} playsInline muted />
          <div className="camera-frame" />
        </div>
        {state !== 'live' && state !== 'starting' && (
          <div style={{ display: 'grid', placeItems: 'center', minHeight: '100%' }}>
            <span className="shutter" aria-hidden style={{ cursor: 'default' }}><Camera size={44} color="#FFFDF8" /></span>
          </div>
        )}
        <input ref={fallbackRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) processImage(f, 'camera'); }} />
      </>
    ),
    footer: state === 'live'
      ? <button className="btn btn-primary" onClick={capture}><Camera size={18} /> Take photo</button>
      : state === 'denied' || !supported
        ? <><button className="btn btn-ghost" onClick={back}>Other options</button><button className="btn btn-primary" onClick={() => fallbackRef.current?.click()}><Camera size={18} /> Use camera app</button></>
        : <><button className="btn btn-ghost" onClick={back}>Not now</button><button className="btn btn-primary" onClick={start} disabled={state === 'starting'}>Allow camera</button></>,
  };
}

function ProcessingView() {
  const j = useUI((s) => s.journal);
  return {
    left: (
      <>
        <PageTitle kicker="log a receipt">Reading your receipt</PageTitle>
        {j.preview && <img src={j.preview} alt="Your receipt photo" className="receipt-thumb" style={{ width: 140, height: 190 }} />}
      </>
    ),
    right: <Loading text="Picking out store, date and items…" />,
  };
}

function ScanFailedView() {
  const j = useUI((s) => s.journal);
  const set = useUI((s) => s.setJournal);
  return {
    left: (
      <>
        <PageTitle kicker="log a receipt">Couldn’t read that</PageTitle>
        <div className="notice bad"><AlertCircle size={20} style={{ flex: 'none' }} /><span>{j.scanNote}</span></div>
        <p className="small muted" style={{ marginTop: 14 }}>Try a flatter, brighter photo with the whole receipt in frame, or type the items in yourself.</p>
      </>
    ),
    right: j.preview ? <img src={j.preview} alt="Your receipt photo" className="receipt-thumb" style={{ width: 160, height: 220 }} /> : null,
    footer: (
      <>
        <button className="btn btn-ghost" onClick={() => set({ view: 'home' })}><RefreshCw size={16} /> Try again</button>
        <button className="btn btn-primary" onClick={() => set({ view: 'review', source: 'manual', receipt: blankReceipt(), fingerprint: null })}><PenLine size={16} /> Enter manually</button>
      </>
    ),
  };
}

function DuplicateView() {
  const j = useUI((s) => s.journal);
  const set = useUI((s) => s.setJournal);
  return {
    left: (
      <>
        <PageTitle>Already logged</PageTitle>
        <div className="notice warn"><AlertCircle size={20} style={{ flex: 'none' }} /><span>This receipt looks like one you’ve already logged, so it can’t earn points or add clutter a second time.</span></div>
      </>
    ),
    right: <p className="small muted">If it really is a different purchase (say, the same order on another day), go back and check the date or items.</p>,
    footer: (
      <>
        {j.duplicateOf && <button className="btn btn-ghost" onClick={() => set({ view: 'history', entryId: j.duplicateOf })}>View earlier entry</button>}
        {j.receipt ? <button className="btn btn-primary" onClick={() => set({ view: 'review' })}>Edit details</button>
          : <button className="btn btn-primary" onClick={() => set({ view: 'home' })}>Back</button>}
      </>
    ),
  };
}

/* ── 2. Check the details (honey) ────────────────────── */
function ReviewView() {
  const j = useUI((s) => s.journal);
  const set = useUI((s) => s.setJournal);
  const r = j.receipt;
  const [touched, setTouched] = useState(false);
  const update = (patch) => set({ receipt: { ...r, ...patch } });
  const updateItem = (id, patch) => update({ items: r.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const removeItem = (id) => update({ items: r.items.filter((i) => i.id !== id) });
  const addItem = () => update({ items: [...r.items, normalizeItem({ name: '' }, r.items.length)] });
  const computed = itemsTotal(r.items);
  const valid = r.items.length > 0 && r.items.every((i) => i.name.trim() && i.name !== 'Unnamed item');

  const confirm = () => {
    setTouched(true);
    if (!valid) return;
    const clean = normalizeReceipt({ ...r, total: r.total || computed });
    const fingerprint = receiptFingerprint(clean);
    const dup = useGame.getState().isDuplicate({ fingerprint });
    if (dup) return set({ view: 'duplicate', duplicateOf: dup.id || null, receipt: clean });
    set({ view: 'reflect', receipt: { ...clean, items: clean.items.map((i) => ({ ...i, reflection: r.items.find((x) => x.id === i.id)?.reflection || '' })) }, fingerprint, assessment: null, result: null });
  };

  return {
    left: (
      <>
        <PageTitle kicker="log a receipt">Check the details</PageTitle>
        {j.scanMode === 'demo' && <DemoNotice />}
        {j.scanNote && j.scanMode !== 'demo' && <div className="notice warn small"><AlertCircle size={18} style={{ flex: 'none' }} /><span>{j.scanNote}</span></div>}
        <p className="small muted" style={{ margin: '12px 0' }}>{j.source === 'manual' ? 'Add what you bought.' : 'Here’s what I found. Fix anything that looks off before you confirm.'}</p>
        <div className="stack">
          {j.preview && <img src={j.preview} alt="Receipt" className="receipt-thumb" />}
          <div className="field"><label htmlFor="store">Store</label><input id="store" className="input" value={r.store} onChange={(e) => update({ store: e.target.value })} placeholder="Where did you shop?" /></div>
          <div className="row">
            <div className="field grow"><label htmlFor="date">Date</label><input id="date" type="date" className="input" value={r.date} onChange={(e) => update({ date: e.target.value })} /></div>
            <div className="field" style={{ width: 130 }}><label htmlFor="total">Total (CAD)</label><MoneyInput id="total" value={r.total} placeholder={computed.toFixed(2)} onChange={(total) => update({ total })} /></div>
          </div>
          <span className="xs muted">Items add up to {formatMoney(computed, r.currency)}</span>
        </div>
      </>
    ),
    right: (
      <div className="stack">
        <div className="row between"><h3>Items</h3><span className="xs muted">{r.items.length} item{r.items.length === 1 ? '' : 's'}</span></div>
        {r.items.map((i) => (
          <div key={i.id} className="review-item">
            <div className="item-row">
              <input aria-label="Item name" className={`input ${touched && !i.name.trim() ? 'invalid' : ''}`} value={i.name === 'Unnamed item' ? '' : i.name} placeholder="Item name" onChange={(e) => updateItem(i.id, { name: e.target.value })} />
              <input aria-label="Quantity" type="number" min="1" className="input" value={i.quantity} onChange={(e) => updateItem(i.id, { quantity: Math.max(1, Number(e.target.value) || 1) })} />
              <MoneyInput aria-label="Line price in Canadian dollars" title="Price for this line, as printed on the receipt" value={i.price} onChange={(price) => updateItem(i.id, { price })} />
              <button className="icon-btn ghost" onClick={() => removeItem(i.id)} aria-label={`Remove ${i.name || 'item'}`}><Trash2 size={18} /></button>
              <select aria-label="Category" className="select cat" value={i.category} onChange={(e) => updateItem(i.id, { category: e.target.value })}>
                {PURCHASE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
          </div>
        ))}
        <button className="btn btn-ghost" onClick={addItem} style={{ justifySelf: 'start' }}><Plus size={18} /> Add item</button>
        {touched && !valid && <div className="notice bad small">Every item needs a name (and you need at least one item).</div>}
      </div>
    ),
    footer: <button className="btn btn-primary" onClick={confirm}>Looks right</button>,
  };
}

/**
 * A price field in Canadian dollars: type "13" and it shows "$13.00" when you
 * move on. While you type it leaves your text alone.
 */
function MoneyInput({ value, onChange, placeholder = '0.00', id, ...rest }) {
  const [text, setText] = useState(null); // what you're typing; null when not editing
  return (
    <span className="money-input">
      <span className="cur" aria-hidden>$</span>
      <input
        id={id} type="text" inputMode="decimal" autoComplete="off" className="input" placeholder={placeholder} {...rest}
        value={text ?? moneyText(value)}
        onFocus={(e) => { setText(moneyText(value)); requestAnimationFrame(() => e.target.select()); }}
        onChange={(e) => {
          const t = e.target.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').replace(/(\.\d{2})\d+/, '$1');
          setText(t);
          onChange(parseMoney(t));
        }}
        onBlur={() => setText(null)}
      />
    </span>
  );
}

/* ── 3. Why did you buy it? (sage) ───────────────────── */
const EXAMPLES = [
  'I needed to replace my old shoes because they were broken.',
  'I bought this sweater because it was on sale, even though I already have several similar ones.',
  'I have been saving for this item for a few months.',
  'I bought this because I was stressed.',
];

function VoiceField({ id, value, onChange, placeholder, rows = 3 }) {
  const voice = useVoice(onChange);
  const [explain, setExplain] = useState(false);
  const toggle = () => {
    if (voice.listening) return voice.stop();
    if (!micExplained()) return setExplain(true);
    voice.start(value);
  };
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div style={{ position: 'relative' }}>
        <textarea id={id} className="textarea" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} style={{ paddingRight: 56 }} />
        {voice.supported && (
          <button type="button" className={`icon-btn mic-btn ${voice.listening ? 'recording' : ''}`} onClick={toggle}
            aria-label={voice.listening ? 'Stop voice input' : 'Speak instead of typing'} aria-pressed={voice.listening}
            style={{ position: 'absolute', right: 8, top: 8, width: 38, height: 38 }}>
            {voice.listening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        )}
      </div>
      {explain && (
        <div className="notice small">
          <Mic size={18} style={{ flex: 'none' }} />
          <div className="stack" style={{ gap: 8 }}>
            <span>Mimo would like to use your microphone to turn what you say into text you can edit. Your browser’s speech service does the converting, and nothing is recorded or saved.</span>
            <div className="row">
              <button className="btn btn-sm btn-ghost" onClick={() => setExplain(false)}>Not now</button>
              <button className="btn btn-sm btn-primary" onClick={() => { setMicExplained(); setExplain(false); voice.start(value); }}>Allow microphone</button>
            </div>
          </div>
        </div>
      )}
      {voice.listening && <span className="xs muted">Listening… tap the mic again to stop.</span>}
      {voice.error && <span className="xs" style={{ color: '#8a4f48' }}>{voice.error}</span>}
    </div>
  );
}

function ReflectView() {
  const j = useUI((s) => s.journal);
  const set = useUI((s) => s.setJournal);
  const r = j.receipt;
  const shared = j.sharedReflection;
  const setItem = (id, reflection) => set({ receipt: { ...r, items: r.items.map((i) => (i.id === id ? { ...i, reflection } : i)) } });
  const setAll = (reflection) => set({ receipt: { ...r, items: r.items.map((i) => ({ ...i, reflection })) } });
  const filled = r.items.every((i) => (i.reflection || '').trim().length > 0);

  return {
    left: (
      <>
        <PageTitle kicker="log a receipt">Why did you buy it?</PageTitle>
        <p className="muted">There are no wrong answers. An honest sentence or two helps Mimo understand your habits. Type, or tap the mic and say it.</p>
        {j.assessError && (
          <div className="notice bad small" style={{ marginTop: 14 }}>
            <AlertCircle size={18} style={{ flex: 'none' }} />
            <div className="stack" style={{ gap: 8 }}>
              <span>{j.assessError} Your reflections are still here.</span>
              <div className="row wrap">
                <button className="btn btn-sm" onClick={() => runAssessment()}><RefreshCw size={14} /> Try again</button>
                <button className="btn btn-sm btn-ghost" onClick={() => runAssessment({ forceDemo: true })}>Use demo feedback (simulated)</button>
              </div>
            </div>
          </div>
        )}
        <div className="stack" style={{ marginTop: 18 }}>
          <span className="page-kicker">for example</span>
          {EXAMPLES.map((e) => <p key={e} className="small" style={{ fontStyle: 'italic' }}>“{e}”</p>)}
        </div>
        {r.items.length > 1 && (
          <label className="row small" style={{ gap: 8, cursor: 'pointer', marginTop: 18 }}>
            <input type="checkbox" checked={!!shared} onChange={(e) => { set({ sharedReflection: e.target.checked }); if (e.target.checked) setAll(r.items[0].reflection || ''); }} />
            Same reason for everything on this receipt
          </label>
        )}
      </>
    ),
    right: shared ? (
      <div className="stack">
        <label htmlFor="ref-all"><strong>{r.items.map((i) => i.name).join(', ')}</strong></label>
        <VoiceField id="ref-all" value={r.items[0].reflection || ''} onChange={setAll} placeholder={EXAMPLES[0]} />
      </div>
    ) : (
      <div className="stack-lg">
        {r.items.map((i, n) => (
          <div key={i.id} className="stack" style={{ gap: 8 }}>
            <div className="row between">
              <label htmlFor={`ref-${i.id}`}><strong>{i.name}</strong> <span className="xs muted">· {catLabel(i.category)}</span></label>
              <span className="xs muted">{formatMoney(i.price, r.currency)}</span>
            </div>
            <VoiceField id={`ref-${i.id}`} value={i.reflection || ''} onChange={(t) => setItem(i.id, t)} placeholder={`e.g. “${EXAMPLES[n % EXAMPLES.length]}”`} />
          </div>
        ))}
      </div>
    ),
    footer: (
      <>
        <span className="xs muted grow">{filled ? '' : 'Add a reason for each item to continue.'}</span>
        <button className="btn btn-primary" disabled={!filled} onClick={() => runAssessment()}><Sparkles size={18} /> Get feedback</button>
      </>
    ),
  };
}

/** Ask the AI (or demo). `onlyIds` re-assesses just those items after a clarification. */
async function runAssessment({ onlyIds = null, forceDemo = false } = {}) {
  const ui = useUI.getState();
  const j = ui.journal;
  const items = j.receipt.items.filter((i) => !onlyIds || onlyIds.includes(i.id));
  ui.setJournal({ view: 'assessing', assessError: null });
  try {
    const res = await assessPurchase({
      purchase: {
        store: j.receipt.store, date: j.receipt.date, currency: j.receipt.currency,
        items: items.map(({ id, name, quantity, price, category, reflection, clarification }) => ({ id, name, quantity, price, category, reflection, clarification })),
      },
      history: historyForAI(useGame.getState().purchases),
      profile: profileForAI(useGame.getState().profile),
    }, { forceDemo });
    const byId = Object.fromEntries((res.items || []).map((a) => [a.id, a]));
    const prev = j.assessment?.items || [];
    const merged = j.receipt.items.map((i) => {
      const a = byId[i.id] || prev.find((p) => p.id === i.id) || { id: i.id, verdict: 'unclear', explanation: 'I couldn’t assess this one. Could you tell me a bit more?' };
      return { ...a, verdict: ['intentional', 'excess', 'unclear'].includes(a.verdict) ? a.verdict : 'unclear' };
    });
    const mode = forceDemo ? 'demo' : (j.assessment?.mode === 'demo' ? 'demo' : res.mode);
    useUI.getState().setJournal({ view: 'assessment', assessment: { mode, items: merged, overallMessage: res.overallMessage || j.assessment?.overallMessage || '' } });
  } catch (e) {
    useUI.getState().setJournal({ view: j.assessment ? 'assessment' : 'reflect', assessError: e.message || 'Something went wrong.' });
  }
}

/* ── 4. Mimo’s thoughts (mist) ───────────────────────── */
function ReceiptSummary({ r }) {
  return (
    <div className="stack" style={{ gap: 0, marginTop: 6 }}>
      <div className="receipt-line"><span><strong>{r.store || 'Purchase'}</strong></span><span className="xs muted">{r.date}</span></div>
      {r.items.map((i) => <div key={i.id} className="receipt-line"><span>{i.name}</span><span>{formatMoney(i.price, r.currency)}</span></div>)}
      <Rule />
      <div className="receipt-line total"><span>TOTAL</span><span>{formatMoney(r.total, r.currency)}</span></div>
    </div>
  );
}

function AssessingView() {
  const j = useUI((s) => s.journal);
  return {
    left: (<><PageTitle kicker="log a receipt">Mimo’s thoughts</PageTitle><ReceiptSummary r={j.receipt} /></>),
    right: <><Loading text="Thinking about your reasons and past purchases…" /><DemoNotice compact /></>,
  };
}

function AssessmentView() {
  const j = useUI((s) => s.journal);
  const set = useUI((s) => s.setJournal);
  const a = j.assessment;
  const [drafts, setDrafts] = useState({});
  const [open, setOpen] = useState({});
  if (!a) {
    return {
      left: <PageTitle kicker="log a receipt">Mimo’s thoughts</PageTitle>,
      right: (
        <div className="stack">
          <div className="notice bad"><AlertCircle size={20} style={{ flex: 'none' }} /><span>{j.assessError || 'The assessment didn’t come through.'}</span></div>
          <div className="row wrap">
            <button className="btn" onClick={() => runAssessment()}><RefreshCw size={16} /> Try again</button>
            <button className="btn btn-ghost" onClick={() => runAssessment({ forceDemo: true })}>Use demo feedback (simulated)</button>
          </div>
        </div>
      ),
    };
  }
  const verdicts = a.items;
  const pts = pointsForAssessment(verdicts);
  const unclear = verdicts.filter((v) => v.verdict === 'unclear').length;

  const clarify = (id) => {
    const text = (drafts[id] || '').trim();
    if (!text) return;
    // disagreeing with Mimo: remember it, so next time it knows this about you
    const v = verdicts.find((x) => x.id === id);
    const item = j.receipt.items.find((i) => i.id === id);
    if (v && v.verdict !== 'unclear') {
      useGame.getState().rememberNote({ item: item?.name, category: item?.category, said: text });
      useUI.getState().toast('Mimo will remember that (Journal → About me)');
    }
    set({ receipt: { ...j.receipt, items: j.receipt.items.map((i) => (i.id === id ? { ...i, clarification: [i.clarification, text].filter(Boolean).join(' ') } : i)) } });
    setDrafts((d) => ({ ...d, [id]: '' }));
    setOpen((o) => ({ ...o, [id]: false }));
    setTimeout(() => runAssessment({ onlyIds: [id] }), 0);
  };

  const apply = () => {
    const items = j.receipt.items.map((i) => {
      const v = verdicts.find((x) => x.id === i.id) || {};
      return { ...i, verdict: v.verdict, explanation: v.explanation, factors: v.factors || [] };
    });
    const result = useGame.getState().applyAssessment({
      receipt: j.receipt, items, overallMessage: a.overallMessage, aiMode: a.mode, fingerprint: j.fingerprint, imageHash: j.imageHash,
    });
    if (result.duplicate) return set({ view: 'duplicate' });
    set({ view: 'result', result: { points: result.points, clutter: result.clutterAdded.length, levels: result.levelsGained, message: a.overallMessage } });
    if (result.levelsGained.length) useUI.getState().queueLevelUps(result.levelsGained);
  };

  return {
    left: (
      <>
        <PageTitle kicker="log a receipt">Mimo’s thoughts</PageTitle>
        {a.mode === 'demo' && <DemoNotice />}
        {j.assessError && <div className="notice bad small"><AlertCircle size={18} style={{ flex: 'none' }} /><span>{j.assessError}</span></div>}
        {a.overallMessage && <p className="display" style={{ fontSize: 20, margin: '14px 0' }}>{a.overallMessage}</p>}
        <div className="stack" style={{ gap: 8, background: 'var(--oat-milk)', borderRadius: 16, padding: 16 }}>
          <strong>When you apply this:</strong>
          <span className="row" style={{ gap: 6 }}><Leaf size={16} /> {pts.total > 0 ? `+${pts.total} points (${[pts.intentional && `${pts.intentional} intentional`, pts.noticed && `+${pts.noticed} for being honest`, pts.bonus && `+${pts.bonus} for reflecting`].filter(Boolean).join(', ')})` : 'No points this time'}</span>
          <span className="row" style={{ gap: 6 }}><Package size={16} /> {pts.excess > 0 ? `Some clutter will appear in your room (${pts.excess} excess item${pts.excess === 1 ? '' : 's'})` : 'No new clutter'}</span>
          {unclear > 0 && <span className="xs muted">{unclear} item{unclear === 1 ? ' still needs' : 's still need'} context and won’t affect your room unless you answer.</span>}
        </div>
      </>
    ),
    right: (
      <div className="stack">
        {verdicts.map((v) => {
          const item = j.receipt.items.find((i) => i.id === v.id);
          const V = VERDICT[v.verdict];
          const showInput = v.verdict === 'unclear' || open[v.id];
          return (
            <div key={v.id} className={`card stack verdict-card ${v.verdict}`}>
              <div className="row between">
                <strong>{item?.name}</strong>
                <span className={`chip ${v.verdict}`}><V.icon size={13} /> {V.label}</span>
              </div>
              <p className="small">{v.explanation}</p>
              {v.verdict === 'unclear' && v.followUpQuestion && (
                <p className="small row" style={{ gap: 6, alignItems: 'flex-start' }}><MessageCircle size={16} style={{ flex: 'none', marginTop: 2 }} /><em>{v.followUpQuestion}</em></p>
              )}
              {showInput ? (
                <div className="stack" style={{ gap: 8 }}>
                  <VoiceField id={`clar-${v.id}`} rows={2} value={drafts[v.id] || ''} onChange={(t) => setDrafts((d) => ({ ...d, [v.id]: t }))}
                    placeholder={v.verdict === 'unclear' ? 'Your answer…' : 'What did Mimo miss? e.g. “It was a birthday gift for my sister.”'} />
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    {v.verdict !== 'unclear' && <button className="btn btn-sm btn-ghost" onClick={() => setOpen((o) => ({ ...o, [v.id]: false }))}>Cancel</button>}
                    <button className="btn btn-sm btn-primary" disabled={!(drafts[v.id] || '').trim()} onClick={() => clarify(v.id)}>Send</button>
                  </div>
                </div>
              ) : (
                <button className="btn btn-sm btn-ghost" style={{ justifySelf: 'start' }} onClick={() => setOpen((o) => ({ ...o, [v.id]: true }))}>Not quite right? Explain more</button>
              )}
            </div>
          );
        })}
      </div>
    ),
    footer: (
      <>
        <button className="btn btn-ghost" onClick={() => set({ view: 'reflect', assessment: null })}>Edit reflections</button>
        <button className="btn btn-primary" onClick={apply} disabled={unclear === verdicts.length} title={unclear === verdicts.length ? 'Answer the question first' : undefined}>Apply to my room</button>
      </>
    ),
  };
}

function ResultView() {
  const j = useUI((s) => s.journal);
  const r = j.result;
  return {
    left: (
      <>
        <PageTitle>All done</PageTitle>
        <p className="display" style={{ fontSize: 20 }}>{r.message || 'Thanks for reflecting.'}</p>
        <div className="row" style={{ marginTop: 18 }}>
          <div className="result-tile" style={{ background: 'var(--soft-sage)' }}><div className="big">+{r.points.total}</div><div className="small">points</div></div>
          <div className="result-tile" style={{ background: r.clutter ? 'var(--honey-butter)' : 'var(--oat-milk)' }}><div className="big">{r.clutter}</div><div className="small">new clutter</div></div>
        </div>
      </>
    ),
    right: (
      <div className="stack">
        {r.levels?.length > 0 && <div className="notice good"><Sparkles size={18} style={{ flex: 'none' }} /><span>You reached level {r.levels.at(-1).level}! New things are waiting in your Catalogue.</span></div>}
        {r.clutter > 0 && <p className="small muted">Clutter isn’t a punishment, just a nudge. You can tidy it up with points from future mindful choices.</p>}
        <ReceiptSummary r={j.receipt} />
      </div>
    ),
    footer: (
      <>
        <button className="btn btn-ghost" onClick={() => useUI.getState().resetJournal('home')}>Log another</button>
        <button className="btn btn-primary" onClick={() => { useUI.getState().resetJournal(); useUI.getState().closePanel(); }}>Back to my room</button>
      </>
    ),
  };
}

/* ── 5. Past receipts (lilac) ────────────────────────── */
function HistoryView() {
  const purchases = useGame((s) => s.purchases);
  const entryId = useUI((s) => s.journal.entryId);
  const set = useUI((s) => s.setJournal);
  const p = purchases.find((x) => x.id === entryId) || purchases[0];
  return {
    left: (
      <>
        <PageTitle>Past receipts</PageTitle>
        {purchases.length === 0 && <p className="muted small">Nothing logged yet. Your reflections will show up here.</p>}
        <div className="stack" style={{ gap: 0 }}>
          {purchases.map((x) => {
            const counts = x.items.reduce((a, i) => ({ ...a, [i.verdict]: (a[i.verdict] || 0) + 1 }), {});
            return (
              <button key={x.id} className={`history-row ${p && x.id === p.id ? 'on' : ''}`} onClick={() => set({ view: 'history', entryId: x.id })}>
                <span className="grow" style={{ textAlign: 'left' }}>
                  <strong>{x.store || 'Purchase'}</strong>
                  <span className="xs muted" style={{ display: 'block' }}>{x.date} · {x.items.length} item{x.items.length === 1 ? '' : 's'} · {formatMoney(x.total, x.currency)}</span>
                </span>
                <span className="row" style={{ gap: 4 }}>
                  {counts.intentional ? <span className="chip intentional">{counts.intentional}</span> : null}
                  {counts.excess ? <span className="chip excess">{counts.excess}</span> : null}
                  {x.aiMode === 'demo' && <span className="chip demo">demo</span>}
                </span>
              </button>
            );
          })}
        </div>
      </>
    ),
    right: p ? (
      <div className="stack">
        <div className="row between">
          <div><h3>{p.store || 'Purchase'}</h3><div className="small muted">{p.date} · {formatMoney(p.total, p.currency)}</div></div>
          <div className="row" style={{ gap: 6 }}>
            {p.pointsAwarded ? <span className="chip"><Leaf size={12} />+{p.pointsAwarded}</span> : null}
            <span className={`chip ${p.aiMode}`}>{p.aiMode === 'demo' ? 'Demo assessment' : 'AI assessment'}</span>
          </div>
        </div>
        {p.overallMessage && <p className="display" style={{ fontSize: 17 }}>{p.overallMessage}</p>}
        {p.items.map((i) => {
          const V = VERDICT[i.verdict] || VERDICT.unclear;
          return (
            <div key={i.id} className={`card stack verdict-card ${i.verdict}`}>
              <div className="row between"><strong>{i.name}</strong><span className={`chip ${i.verdict}`}><V.icon size={13} /> {V.label}</span></div>
              <div className="xs muted">{catLabel(i.category)} · qty {i.quantity} · {formatMoney(i.price, p.currency)}</div>
              {i.reflection && <p className="small">“{i.reflection}”</p>}
              {i.clarification && <p className="small muted">Added: “{i.clarification}”</p>}
              {i.explanation && <p className="small" style={{ background: 'var(--oat-milk)', padding: 10, borderRadius: 10 }}>{i.explanation}</p>}
            </div>
          );
        })}
      </div>
    ) : <div style={{ display: 'grid', placeItems: 'center', minHeight: '100%' }}><p className="muted small">Pick a receipt to see your reflection.</p></div>,
  };
}

/* ── Receipt steps bar (inside "Log a receipt") ──────── */
function FlowSteps() {
  const j = useUI((s) => s.journal);
  const set = useUI((s) => s.setJournal);
  const busy = j.view === 'processing' || j.view === 'assessing';
  const reached = ['add'];
  if (j.receipt) reached.push('review');
  if (j.fingerprint) reached.push('reflect');
  if (j.assessment || j.result) reached.push('feedback');
  const current = STEP_OF[j.view];
  const go = (id) => {
    if (busy || !reached.includes(id) || id === current) return;
    set({ view: { add: j.result ? 'home' : 'home', review: 'review', reflect: 'reflect', feedback: j.result ? 'result' : 'assessment' }[id] });
  };
  return (
    <ol className="flow-steps" aria-label="Logging a receipt">
      {FLOW.map((f, i) => {
        const state = f.id === current ? 'on' : reached.includes(f.id) ? 'done' : '';
        return (
          <li key={f.id} className={state}>
            <button type="button" onClick={() => go(f.id)} disabled={busy || !reached.includes(f.id)} aria-current={f.id === current ? 'step' : undefined}>
              <span className="n">{state === 'done' && f.id !== current ? <Check size={11} /> : i + 1}</span>{f.label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/* ── Contents: where everything is ───────────────────── */
function ContentsView() {
  const set = useUI((s) => s.setJournal);
  const purchases = useGame((s) => s.purchases);
  const pages = useGame((s) => s.journalPages) || [];
  const j = useUI((s) => s.journal);
  const today = new Date();
  const prompt = promptOfTheDay(today);
  const inProgress = j.receipt && !j.result;
  const profile = useGame((s) => s.profile);
  const hasProfile = !!(profile?.matters?.length || profile?.mattersText || profile?.workingOn?.length || profile?.workingText || profile?.enough);
  const items = [
    { id: 'receipt', icon: Receipt, color: 'rose-milk', title: inProgress ? 'Finish your receipt' : 'Log a receipt', text: 'Scan, upload or type something you bought, then think about why.', go: () => set({ view: inProgress ? (j.flowView || 'review') : 'home' }) },
    { id: 'write', icon: NotebookPen, color: 'soft-sage', title: 'Write a page', text: 'Free writing: how today felt, what you want, what you skipped.', go: () => set({ view: 'write', pageId: null, draft: '', mood: null, prompt: null }) },
    { id: 'pages', icon: BookOpen, color: 'honey-butter', title: 'My pages', text: pages.length ? `${pages.length} page${pages.length === 1 ? '' : 's'} so far.` : 'Everything you write lives here.', go: () => set({ view: 'pages' }) },
    { id: 'history', icon: Library, color: 'lilac-haze', title: 'Past receipts', text: purchases.length ? `${purchases.length} receipt${purchases.length === 1 ? '' : 's'} and what you thought about them.` : 'Your logged receipts and reflections.', go: () => set({ view: 'history' }) },
    { id: 'me', icon: Heart, color: 'morning-mist', title: 'About me', text: hasProfile ? 'What matters to you, so Mimo judges by your values.' : 'Tell Mimo what matters to you. Everyone’s “need” is different.', go: () => set({ view: 'me' }) },
  ];
  return {
    left: (
      <>
        <PageTitle kicker={today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}>My journal</PageTitle>
        <p className="muted">A quiet place for your receipts and your thoughts. Pick where to go, or use the coloured tabs on the edge.</p>
        <div className="prompt-card">
          <span className="xs page-kicker">Today’s question</span>
          <p className="display">{prompt}</p>
          <button className="btn btn-sm" onClick={() => set({ view: 'write', pageId: null, draft: '', mood: null, prompt })}><PenLine size={15} /> Write about it</button>
        </div>
        <div className="row" style={{ gap: 10, marginTop: 16 }}>
          <div className="result-tile" style={{ background: 'var(--oat-milk)' }}><div className="big">{purchases.length}</div><div className="small">receipts</div></div>
          <div className="result-tile" style={{ background: 'var(--oat-milk)' }}><div className="big">{pages.length}</div><div className="small">pages</div></div>
        </div>
      </>
    ),
    right: (
      <nav className="toc" aria-label="Journal contents">
        <h3 className="toc-title">Contents</h3>
        {items.map((it, i) => (
          <button key={it.id} className="toc-row" onClick={it.go} style={{ '--accent': `var(--${it.color})` }}>
            <span className="toc-n">{String(i + 1).padStart(2, '0')}</span>
            <span className="toc-icon"><it.icon size={20} aria-hidden /></span>
            <span className="toc-text"><b>{it.title}</b><span className="small muted">{it.text}</span></span>
            <ChevronRight size={18} aria-hidden className="toc-go" />
          </button>
        ))}
      </nav>
    ),
  };
}

/* ── Write a page ─────────────────────────────────────── */
function WriteView() {
  const j = useUI((s) => s.journal);
  const set = useUI((s) => s.setJournal);
  const pages = useGame((s) => s.journalPages) || [];
  const editing = j.pageId ? pages.find((p) => p.id === j.pageId) : null;
  const draft = j.draft ?? '';
  const voice = useVoice((text) => set({ draft: text }));
  const save = () => {
    if (voice.listening) voice.stop();
    const id = useGame.getState().savePage({ id: editing?.id, text: draft, mood: j.mood || null, prompt: j.prompt || null });
    if (!id) return;
    useUI.getState().toast(editing ? 'Page updated' : 'Saved to your journal');
    set({ view: 'pages', pageId: id, draft: '', mood: null, prompt: null });
  };
  const date = editing ? new Date(editing.createdAt) : new Date();
  return {
    left: (
      <>
        <PageTitle kicker={editing ? 'editing a page' : 'a new page'}>Write a page</PageTitle>
        <p className="muted small">Anything goes. Nobody reads this but you (and it isn’t sent to the AI).</p>
        <h4 className="journal-h4">How are you feeling?</h4>
        <div className="mood-row" role="radiogroup" aria-label="Mood">
          {MOODS.map((m) => (
            <button key={m.id} role="radio" aria-checked={j.mood === m.id} className={`mood ${j.mood === m.id ? 'on' : ''}`} style={{ '--mood': `var(--${m.color})` }} onClick={() => set({ mood: j.mood === m.id ? null : m.id })}>
              <span className="dot" />{m.label}
            </button>
          ))}
        </div>
        <h4 className="journal-h4">Need a starting point?</h4>
        <div className="prompt-list">
          {PROMPTS.map((p) => (
            <button key={p} className={`prompt-chip ${j.prompt === p ? 'on' : ''}`} onClick={() => set({ prompt: j.prompt === p ? null : p })}>{p}</button>
          ))}
        </div>
      </>
    ),
    right: (
      <div className="lined-page">
        <div className="lined-head">
          <span className="xs page-kicker">{date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          {j.prompt && <p className="display lined-prompt">{j.prompt}</p>}
        </div>
        <textarea className="lined" value={draft} onChange={(e) => set({ draft: e.target.value })} placeholder={j.prompt ? 'Start writing…' : 'Dear journal…'} aria-label="Your page" autoFocus />
        {voice.supported && (
          <div className="row" style={{ gap: 8 }}>
            <button className={`btn btn-sm ${voice.listening ? 'btn-rose' : 'btn-ghost'}`} onClick={() => (voice.listening ? voice.stop() : voice.start(draft))}>
              {voice.listening ? <><MicOff size={15} /> Stop</> : <><Mic size={15} /> Speak instead</>}
            </button>
            {voice.error && <span className="xs muted">{voice.error}</span>}
          </div>
        )}
      </div>
    ),
    footer: (
      <>
        {editing && <button className="btn btn-ghost" onClick={() => set({ view: 'pages', draft: '', mood: null, prompt: null })}>Cancel</button>}
        <button className="btn btn-primary" onClick={save} disabled={!draft.trim()}><Check size={16} /> {editing ? 'Save changes' : 'Save page'}</button>
      </>
    ),
  };
}

/* ── My pages ─────────────────────────────────────────── */
function PagesView() {
  const j = useUI((s) => s.journal);
  const set = useUI((s) => s.setJournal);
  const pages = useGame((s) => s.journalPages) || [];
  const [confirm, setConfirm] = useState(false);
  const p = pages.find((x) => x.id === j.pageId) || pages[0];
  const moodOf = (id) => MOODS.find((m) => m.id === id);
  const fmt = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return {
    left: (
      <>
        <PageTitle>My pages</PageTitle>
        {pages.length === 0 ? (
          <div className="stack">
            <p className="muted small">Nothing written yet. Your pages will show up here.</p>
            <button className="btn" onClick={() => set({ view: 'write', pageId: null, draft: '', mood: null, prompt: null })}><PenLine size={16} /> Write your first page</button>
          </div>
        ) : (
          <div className="stack" style={{ gap: 0 }}>
            {pages.map((x) => {
              const m = moodOf(x.mood);
              return (
                <button key={x.id} className={`history-row ${p && x.id === p.id ? 'on' : ''}`} onClick={() => { setConfirm(false); set({ view: 'pages', pageId: x.id }); }}>
                  <span className="mood-dot" style={{ background: m ? `var(--${m.color})` : 'transparent' }} title={m?.label} />
                  <span className="grow" style={{ textAlign: 'left', minWidth: 0 }}>
                    <strong className="page-line">{x.prompt || x.text.split('\n')[0]}</strong>
                    <span className="xs muted" style={{ display: 'block' }}>{fmt(x.createdAt)}{m ? ` · ${m.label}` : ''}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </>
    ),
    right: p ? (
      <div className="lined-page">
        <div className="lined-head">
          <span className="xs page-kicker">{new Date(p.createdAt).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}{moodOf(p.mood) ? ` · feeling ${moodOf(p.mood).label.toLowerCase()}` : ''}</span>
          {p.prompt && <p className="display lined-prompt">{p.prompt}</p>}
        </div>
        <div className="lined read">{p.text}</div>
      </div>
    ) : <div style={{ display: 'grid', placeItems: 'center', minHeight: '100%' }}><p className="muted small">Your pages will appear here.</p></div>,
    footer: p ? (
      confirm ? (
        <>
          <span className="small" style={{ marginRight: 'auto' }}>Delete this page? It can’t be undone.</span>
          <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Keep it</button>
          <button className="btn btn-rose" onClick={() => { useGame.getState().deletePage(p.id); setConfirm(false); set({ pageId: null }); useUI.getState().toast('Page deleted'); }}><Trash2 size={15} /> Delete</button>
        </>
      ) : (
        <>
          <button className="btn btn-ghost" onClick={() => setConfirm(true)}><Trash2 size={15} /> Delete</button>
          <button className="btn" onClick={() => set({ view: 'write', pageId: p.id, draft: p.text, mood: p.mood, prompt: p.prompt })}><Pencil size={15} /> Edit</button>
          <button className="btn btn-primary" onClick={() => set({ view: 'write', pageId: null, draft: '', mood: null, prompt: null })}><PenLine size={15} /> New page</button>
        </>
      )
    ) : null,
  };
}

/* ── About me: what matters to you ────────────────────── */
function ChipPicker({ options, chosen, onChange, label }) {
  const toggle = (o) => onChange(chosen.includes(o) ? chosen.filter((x) => x !== o) : [...chosen, o]);
  return (
    <div className="chip-pick" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" className={`pick ${chosen.includes(o) ? 'on' : ''}`} aria-pressed={chosen.includes(o)} onClick={() => toggle(o)}>
          {chosen.includes(o) && <Check size={13} aria-hidden />}{o}
        </button>
      ))}
    </div>
  );
}

function AboutMeView() {
  const profile = useGame((s) => s.profile) || {};
  const setProfile = useGame((s) => s.setProfile);
  const notes = profile.notes || [];
  const p = { matters: [], mattersText: '', workingOn: [], workingText: '', enough: '', ...profile };
  return {
    left: (
      <>
        <PageTitle kicker="so Mimo gets you">About me</PageTitle>
        <p className="small muted">There’s no single line between a want and a need. A sale top can be a real need for one person and an impulse for another; 100 Pokémon cards can matter as much as 10 do to someone else. Tell Mimo what matters to <em>you</em>, and it’ll judge each purchase by that. You can change this any time.</p>
        <h4 className="journal-h4">What matters to me</h4>
        <ChipPicker label="What matters to me" options={MATTERS} chosen={p.matters} onChange={(matters) => setProfile({ matters })} />
        <textarea className="textarea" rows={2} style={{ marginTop: 8 }} value={p.mattersText} maxLength={200}
          placeholder="In your own words, e.g. “My Pokémon collection is my happy place.”"
          onChange={(e) => setProfile({ mattersText: e.target.value })} aria-label="What matters to me, in my own words" />
        <h4 className="journal-h4">My idea of “enough”</h4>
        <textarea className="textarea" rows={2} value={p.enough} maxLength={300}
          placeholder="e.g. “10 tops I love is enough for me.” or “I’m going for the full set.”"
          onChange={(e) => setProfile({ enough: e.target.value })} aria-label="My idea of enough" />
      </>
    ),
    right: (
      <div className="stack">
        <h4 className="journal-h4" style={{ marginTop: 0 }}>What I’m working on</h4>
        <ChipPicker label="What I’m working on" options={WORKING_ON} chosen={p.workingOn} onChange={(workingOn) => setProfile({ workingOn })} />
        <textarea className="textarea" rows={2} value={p.workingText} maxLength={200}
          placeholder="Anything else, e.g. “Revamping my closet for school, max 6 pieces.”"
          onChange={(e) => setProfile({ workingText: e.target.value })} aria-label="What I'm working on, in my own words" />
        <h4 className="journal-h4">Things Mimo remembers</h4>
        {notes.length === 0
          ? <p className="xs muted">When you tell Mimo “not quite right” about a purchase, it remembers what you said here, so it gets you better next time.</p>
          : (
            <ul className="notes-list">
              {notes.map((n) => (
                <li key={n.id}>
                  <span className="grow"><strong>{n.item || 'A purchase'}</strong><span className="small"> “{n.said}”</span><span className="xs muted" style={{ display: 'block' }}>{n.date}</span></span>
                  <button className="icon-btn ghost" onClick={() => useGame.getState().forgetNote(n.id)} aria-label={`Forget the note about ${n.item || 'this purchase'}`} title="Forget this"><X size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        <p className="xs muted row" style={{ gap: 6 }}><ShieldCheck size={14} style={{ flex: 'none' }} /> This is sent with your receipts to the AI so it can judge fairly. It’s saved automatically.</p>
      </div>
    ),
  };
}
