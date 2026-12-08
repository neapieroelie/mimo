// Mimo AI: the shared logic behind the local Express server (server/index.mjs)
// and the Vercel functions (api/ai/*.js). The API key never leaves the server.
//
// Limits (live AI costs money): when Supabase is configured, every AI call must
// come from a signed-in player (a guest counts), and is counted per player per
// day and across everyone per day, in the database (see supabase/migrations).
//
// Privacy: receipt images are forwarded to the AI provider and then dropped.
// Nothing is written to disk and request bodies are never logged.
import { RECEIPT_TOOL, ASSESS_TOOL, RECEIPT_SYSTEM, ASSESS_SYSTEM } from './prompts.mjs';

const env = (k, d = '') => process.env[k] ?? d;
const KEY = () => env('ANTHROPIC_API_KEY');
const MODEL = () => env('ANTHROPIC_MODEL', 'claude-sonnet-5-5');
const API = () => `${env('ANTHROPIC_BASE_URL', 'https://api.anthropic.com')}/v1/messages`;
const SUPABASE_URL = () => env('SUPABASE_URL') || env('VITE_SUPABASE_URL');
const SERVICE_KEY = () => env('SUPABASE_SERVICE_ROLE_KEY');
const limits = () => ({ player: Number(env('AI_DAILY_LIMIT', '20')), everyone: Number(env('AI_GLOBAL_DAILY_LIMIT', '300')) });
const quotasOn = () => Boolean(SUPABASE_URL() && SERVICE_KEY());

/** On Vercel, live AI needs the database for limits; locally it's optional. */
const liveAllowed = () => Boolean(KEY()) && (quotasOn() || !env('VERCEL'));

export function aiStatus() {
  const live = liveAllowed();
  return { live, model: live ? MODEL() : null, limit: live && quotasOn() ? limits().player : null };
}

/** Who is asking (from the player's Supabase session), or null. */
async function playerFrom(authHeader) {
  const token = (authHeader || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const r = await fetch(`${SUPABASE_URL()}/auth/v1/user`, { headers: { apikey: SERVICE_KEY(), authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const u = await r.json();
  return u?.id || null;
}

/** Count one AI call for this player today. Returns null if allowed, or { status, error }. */
async function useQuota(authHeader) {
  if (!quotasOn()) return null;
  const user = await playerFrom(authHeader);
  if (!user) return { status: 401, error: 'Please reload the game to start a save, then try again.' };
  const { player, everyone } = limits();
  const r = await fetch(`${SUPABASE_URL()}/rest/v1/rpc/use_ai`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY(), authorization: `Bearer ${SERVICE_KEY()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_user: user, p_limit: player, p_global: everyone }),
  });
  if (!r.ok) return { status: 503, error: 'The AI is resting right now. Try again later, or use demo mode.' };
  const res = await r.json();
  if (res?.ok) return null;
  return res?.reason === 'global'
    ? { status: 429, error: 'Mimo’s AI has helped a lot of people today and is resting until tomorrow. Demo mode still works.' }
    : { status: 429, error: `You’ve used today’s ${player} AI checks. They come back tomorrow; demo mode still works.` };
}

async function callClaude({ system, content, tool, maxTokens = 2000 }) {
  const r = await fetch(API(), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': KEY(), 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: MODEL(),
      max_tokens: maxTokens,
      system,
      tools: [tool],
      tool_choice: { type: 'tool', name: tool.name },
      messages: [{ role: 'user', content }],
    }),
  });
  if (!r.ok) {
    const text = await r.text().catch(() => '');
    const err = new Error(`AI provider error ${r.status}`);
    err.detail = text.slice(0, 300);
    throw err;
  }
  const data = await r.json();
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

/** POST /api/ai/assess → { status, json } */
export async function assess(body, authHeader) {
  if (!liveAllowed()) return notLive;
  const { purchase, history } = body || {};
  if (!purchase?.items?.length) return { status: 400, json: { error: 'No items to assess.' } };
  const blocked = await useQuota(authHeader);
  if (blocked) return { status: blocked.status, json: { error: blocked.error, limited: blocked.status === 429 } };
  try {
    const json = await callClaude({
      system: ASSESS_SYSTEM,
      tool: ASSESS_TOOL,
      maxTokens: 3000,
      content: [{ type: 'text', text: JSON.stringify({ today: new Date().toISOString().slice(0, 10), purchase, history: (history || []).slice(0, 60) }) }],
    });
    return { status: 200, json };
  } catch (e) {
    console.error('[assess]', e.message, e.detail || '');
    return { status: 502, json: { error: 'Could not assess right now.' } };
  }
}
