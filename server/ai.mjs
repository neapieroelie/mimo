// Mimo AI: the shared logic behind the local Express server (server/index.mjs)
// and the Vercel functions (api/ai/*.js). The API key never leaves the server.
//
// Limits (live AI costs money): when Supabase is configured, every AI call must
// come from a signed-in player (a guest counts), and is counted per player per
// day and across everyone per day, in the database (see supabase/migrations).
// The server uses only the public anon key plus the player's own sign-in token:
// no all-access secret key is needed.
//
// Privacy: receipt images are forwarded to the AI provider and then dropped.
// Nothing is written to disk and request bodies are never logged.
import { RECEIPT_TOOL, ASSESS_TOOL, RECEIPT_SYSTEM, ASSESS_SYSTEM } from './prompts.mjs';

const env = (k, d = '') => process.env[k] ?? d;
const KEY = () => env('ANTHROPIC_API_KEY');
const MODEL = () => env('ANTHROPIC_MODEL', 'claude-sonnet-5-5');
const API = () => `${env('ANTHROPIC_BASE_URL', 'https://api.anthropic.com')}/v1/messages`;
const SUPABASE_URL = () => env('SUPABASE_URL') || env('VITE_SUPABASE_URL');
const ANON_KEY = () => env('SUPABASE_ANON_KEY') || env('VITE_SUPABASE_ANON_KEY');
const limits = () => ({ player: Number(env('AI_DAILY_LIMIT', '20')), everyone: Number(env('AI_GLOBAL_DAILY_LIMIT', '300')) });
const quotasOn = () => Boolean(SUPABASE_URL() && ANON_KEY());

/** On Vercel, live AI needs the database for limits; locally it's optional. */
const liveAllowed = () => Boolean(KEY()) && (quotasOn() || !env('VERCEL'));

export function aiStatus() {
  const live = liveAllowed();
  return { live, model: live ? MODEL() : null, limit: live && quotasOn() ? limits().player : null };
}

/** Count one AI call for this player today. Returns null if allowed, or { status, error }. */
async function useQuota(authHeader) {
  if (!quotasOn()) return null;
  const token = (authHeader || '').replace(/^Bearer\s+/i, '');
  const signedOut = { status: 401, error: 'Please reload the game to start a save, then try again.' };
  if (!token) return signedOut;
  const { player, everyone } = limits();
  // counts against the player in the token (the database checks it)
  const r = await fetch(`${SUPABASE_URL()}/rest/v1/rpc/use_ai`, {
    method: 'POST',
    headers: { apikey: ANON_KEY(), authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_limit: player, p_global: everyone }),
  });
  if (r.status === 401 || r.status === 403) return signedOut;
  if (!r.ok) return { status: 503, error: 'The AI is resting right now. Try again later, or use demo mode.' };
  const res = await r.json();
  if (res?.ok) return null;
  return res?.reason === 'global'
    ? { status: 429, error: 'Mimo’s AI has helped a lot of people today and is resting until tomorrow. Demo mode still works.' }
    : { status: 429, error: `You’ve used today’s ${player} AI checks. They come back tomorrow; demo mode still works.` };
}

/** JSON-schema format for structured outputs: every object closed (additionalProperties: false). */
function closed(schema) {
  if (!schema || typeof schema !== 'object') return schema;
  const out = Array.isArray(schema) ? schema.map(closed) : { ...schema };
  if (out.type === 'object') {
    out.additionalProperties = false;
    out.properties = Object.fromEntries(Object.entries(out.properties || {}).map(([k, v]) => [k, closed(v)]));
  }
  if (out.items) out.items = closed(out.items);
  return out;
}

async function post(body) {
  const r = await fetch(API(), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': KEY(), 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const text = await r.text().catch(() => '');
    const err = new Error(`AI provider error ${r.status}`);
    err.status = r.status;
    err.detail = text.slice(0, 300);
    throw err;
  }
  return r.json();
}

/**
 * Ask Claude for a result in a fixed shape (the tool's input_schema).
 * Uses structured outputs (JSON schema); newer models don't accept a forced
 * tool_choice. Falls back to offering the tool if structured outputs are refused.
 */
async function callClaude({ system, content, tool, maxTokens = 2000 }) {
  const base = { model: MODEL(), max_tokens: maxTokens, system, messages: [{ role: 'user', content }] };
  try {
    const data = await post({ ...base, output_config: { format: { type: 'json_schema', schema: closed(tool.input_schema) } } });
    const text = data.content?.filter((b) => b.type === 'text').map((b) => b.text).join('') || '';
    return JSON.parse(text);
  } catch (e) {
    if (e.status !== 400) throw e;
    console.warn('[ai] structured output refused, trying the tool instead:', e.detail);
  }
  const data = await post({ ...base, system: `${system}\n\nAlways answer by calling the ${tool.name} tool.`, tools: [tool], tool_choice: { type: 'auto' } });
  const block = data.content?.find((b) => b.type === 'tool_use');
  if (!block) throw new Error('AI returned no structured result');
  return block.input;
}

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const notLive = { status: 503, json: { error: 'AI is not set up on the server. The game will use demo mode.' } };

/** POST /api/ai/receipt → { status, json } */
export async function readReceipt(body, authHeader) {
  if (!liveAllowed()) return notLive;
  const { imageBase64, mediaType } = body || {};
  if (!imageBase64 || !IMAGE_TYPES.has(mediaType)) return { status: 400, json: { error: 'Send imageBase64 and a JPEG, PNG, WebP or GIF mediaType.' } };
  const blocked = await useQuota(authHeader);
  if (blocked) return { status: blocked.status, json: { error: blocked.error, limited: blocked.status === 429 } };
  try {
    const json = await callClaude({
      system: RECEIPT_SYSTEM,
      tool: RECEIPT_TOOL,
      content: [
        { type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBase64 } },
        { type: 'text', text: 'Read this receipt.' },
      ],
    });
    return { status: 200, json };
  } catch (e) {
    console.error('[receipt]', e.message, e.detail || '');
    return { status: 502, json: { error: 'Could not read the receipt right now.' } };
  }
}

/** Keep the player's profile small and plain text (it comes from the browser). */
function cleanProfile(p) {
  if (!p || typeof p !== 'object') return null;
  const str = (v, n) => String(v ?? '').slice(0, n);
  const list = (v, n, len) => (Array.isArray(v) ? v.slice(0, n).map((x) => str(x, len)) : []);
  return {
    values: list(p.values, 16, 200),
    workingOn: list(p.workingOn, 12, 200),
    enough: str(p.enough, 300),
    notes: (Array.isArray(p.notes) ? p.notes.slice(0, 25) : []).map((n) => ({ date: str(n?.date, 10), item: str(n?.item, 60), category: str(n?.category, 20), said: str(n?.said, 240) })),
  };
}

/** POST /api/ai/assess → { status, json } */
export async function assess(body, authHeader) {
  if (!liveAllowed()) return notLive;
  const { purchase, history } = body || {};
  const profile = cleanProfile(body?.profile);
  if (!purchase?.items?.length) return { status: 400, json: { error: 'No items to assess.' } };
  const blocked = await useQuota(authHeader);
  if (blocked) return { status: blocked.status, json: { error: blocked.error, limited: blocked.status === 429 } };
  try {
    const json = await callClaude({
      system: ASSESS_SYSTEM,
      tool: ASSESS_TOOL,
      maxTokens: 3000,
      content: [{ type: 'text', text: JSON.stringify({ today: new Date().toISOString().slice(0, 10), purchase, profile, history: (history || []).slice(0, 60) }) }],
    });
    // structured outputs don't promise the capitalisation of enum values
    json.items = (json.items || []).map((i) => ({ ...i, verdict: String(i.verdict || '').toLowerCase() }));
    return { status: 200, json };
  } catch (e) {
    console.error('[assess]', e.message, e.detail || '');
    return { status: 502, json: { error: 'Could not assess right now.' } };
  }
}
