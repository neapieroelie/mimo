// Receipt helpers: cleaning AI output, privacy scrubbing, duplicate detection.
import { PURCHASE_CATEGORIES } from '../../config/progression.js';

/** Today's date in the player's own time zone, YYYY-MM-DD. */
export function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const CATEGORY_IDS = new Set(PURCHASE_CATEGORIES.map((c) => c.id));

/** Mask long digit runs (card / account numbers) and drop anything that looks like auth codes. */
export function scrubSensitive(text) {
  if (!text) return '';
  return String(text)
    .replace(/\b(?:\d[ -]?){12,19}\b/g, '••••')
    .replace(/\b(?:auth|approval|card|acct|account)\s*(?:#|no\.?|number|code)?\s*[:#]?\s*\w+/gi, '')
    .trim();
}

export function normalizeItem(raw, idx = 0) {
  const qty = Number(raw.quantity);
  const price = Number(String(raw.price ?? '').replace(/[^0-9.\-]/g, ''));
  return {
    id: raw.id || `item-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name: scrubSensitive(raw.name || '').slice(0, 80) || 'Unnamed item',
    quantity: Number.isFinite(qty) && qty > 0 ? Math.round(qty) : 1,
    price: Number.isFinite(price) ? Math.round(price * 100) / 100 : 0,
    category: CATEGORY_IDS.has(raw.category) ? raw.category : 'other',
  };
}

/** Only keep the fields Mimo needs — no card numbers, addresses, cashier names, etc. */
export function normalizeReceipt(raw = {}) {
  const items = (raw.items || []).map(normalizeItem);
  const total = Number(raw.total);
  return {
    store: scrubSensitive(raw.store || '').slice(0, 60),
    date: /^\d{4}-\d{2}-\d{2}$/.test(raw.date || '') ? raw.date : todayLocal(),
    // Mimo is Canadian: every receipt is in Canadian dollars
    currency: 'CAD',
    items,
    total: Number.isFinite(total) && total > 0 ? Math.round(total * 100) / 100 : itemsTotal(items),
  };
}

export function itemsTotal(items) {
  // `price` is the line price as printed on the receipt (already × quantity)
  return Math.round(items.reduce((s, i) => s + (Number(i.price) || 0), 0) * 100) / 100;
}

/**
 * Content fingerprint: same store + date + total + item names ⇒ same receipt,
 * even if photographed twice. Stored instead of the image itself.
 */
export function receiptFingerprint(r) {
  const names = r.items.map((i) => i.name.toLowerCase().replace(/[^a-z0-9]/g, '')).sort().join('|');
  return [r.store.toLowerCase().replace(/[^a-z0-9]/g, ''), r.date, Number(r.total).toFixed(2), names].join('::');
}

export async function hashBytes(buffer) {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** $13 → "$13.00" (Canadian dollars show as plain "$"). */
export function formatMoney(n, currency = 'CAD') {
  try {
    return new Intl.NumberFormat(currency === 'CAD' ? 'en-CA' : undefined, { style: 'currency', currency }).format(n || 0);
  } catch {
    return `$${(n || 0).toFixed(2)}`;
  }
}

/** What a price field shows: 13 → "13.00", empty stays empty. */
export const moneyText = (n) => (Number(n) ? (Math.round(Number(n) * 100) / 100).toFixed(2) : '');

/** Read a typed price: "$13", "13.5", "1,299.99" → 13 / 13.5 / 1299.99 (two decimals). */
export function parseMoney(text) {
  const n = parseFloat(String(text ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}
