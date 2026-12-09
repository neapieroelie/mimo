// Talks to the Mimo server proxy (server/index.mjs). Falls back to demo mode
// when the server has no key or can't be reached. Results always carry
// `mode: 'live' | 'demo'` so the UI can label them honestly.
import { demoReadReceipt, demoAssess } from './demo.js';
import { accessToken } from '../cloud/cloud.js';

/** JSON headers, plus the player's sign-in token so the server can count daily AI use. */
async function headers() {
  const token = await accessToken().catch(() => null);
  return { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) };
}

const API = import.meta.env?.VITE_API_BASE ?? '';
let statusPromise = null;

export function getAIStatus() {
  if (!statusPromise) {
    statusPromise = fetch(`${API}/api/ai/status`)
      .then((r) => (r.ok ? r.json() : { live: false }))
      .then((s) => ({ live: Boolean(s.live), model: s.model || null, limit: s.limit ?? null }))
      .catch(() => ({ live: false, model: null }));
  }
  return statusPromise;
}

/** Downscale + re-encode as JPEG (also strips EXIF/location data). */
export async function prepareImage(file, maxSide = 1600) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return { base64: dataUrl.split(',')[1], mediaType: 'image/jpeg', preview: dataUrl };
}

export async function readReceipt(file, { forceDemo = false } = {}) {
  const status = await getAIStatus();
  if (!status.live || forceDemo) return { mode: 'demo', ...(await demoReadReceipt()) };
  const img = await prepareImage(file);
  const r = await fetch(`${API}/api/ai/receipt`, {
    method: 'POST',
    headers: await headers(),
    body: JSON.stringify({ imageBase64: img.base64, mediaType: img.mediaType }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'The receipt reader is unavailable.');
  return { mode: 'live', ...data };
}

export async function assessPurchase(payload, { forceDemo = false } = {}) {
  const status = await getAIStatus();
  if (!status.live || forceDemo) return { mode: 'demo', ...(await demoAssess(payload)) };
  const r = await fetch(`${API}/api/ai/assess`, {
    method: 'POST',
    headers: await headers(),
    body: JSON.stringify(payload),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'The assessment service is unavailable.');
  return { mode: 'live', ...data };
}

/** Compact purchase history sent with each assessment (no images, no totals). */
export function historyForAI(purchases, limit = 60) {
  const out = [];
  for (const p of purchases) {
    for (const i of p.items) {
      out.push({ date: p.date, name: i.name, category: i.category, verdict: i.verdict, reason: (i.reflection || '').slice(0, 140) });
      if (out.length >= limit) return out;
    }
  }
  return out;
}

/**
 * What matters to this player, for the AI (and the demo rules): their values,
 * what they're working on, their idea of "enough", and corrections they've made.
 */
export function profileForAI(profile = {}) {
  const join = (chips = [], text = '') => [...chips, ...(text ? [text] : [])].map((x) => String(x).slice(0, 200));
  return {
    values: join(profile.matters, profile.mattersText),
    // goals set in Journal → Goals count as what they're working on
    workingOn: [...join(profile.workingOn, profile.workingText), ...(profile.goals || []).filter((g) => !g.done).slice(0, 5).map((g) => `Goal: ${String(g.text).slice(0, 140)}`)],
    enough: (profile.enough || '').slice(0, 300),
    notes: (profile.notes || []).slice(0, 25).map(({ date, item, category, said }) => ({ date, item, category, said })),
  };
}
