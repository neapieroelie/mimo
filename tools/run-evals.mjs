// Runs the want-vs-need test set (tools/evals/cases.mjs) against the real AI and
// shows where Mimo's verdict matches what a fair friend would say.
//
// Locally, with the Anthropic key in .env:
//   node --env-file=.env tools/run-evals.mjs
// Against the live site (uses your player's daily AI checks):
//   node tools/run-evals.mjs --url https://playmimo.vercel.app --token <a player's access token>
import { PERSONAS } from './evals/cases.mjs';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const url = opt('--url');
const token = opt('--token');

async function ask(persona) {
  const purchase = { store: 'Test', date: new Date().toISOString().slice(0, 10), currency: 'CAD', items: persona.items.map(({ expect, ...i }) => ({ quantity: 1, ...i })) };
  const body = { purchase, history: persona.history || [], profile: persona.profile };
  if (url) {
    const r = await fetch(`${url}/api/ai/assess`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    const json = await r.json();
    if (!r.ok) throw new Error(json.error || r.status);
    return json;
  }
  const { assess } = await import('../server/ai.mjs');
  const { status, json } = await assess(body);
  if (status !== 200) throw new Error(json.error || status);
  return json;
}

let pass = 0;
let total = 0;
for (const p of PERSONAS) {
  let res;
  try { res = await ask(p); } catch (e) { console.log(`✗ ${p.who}: ${e.message}`); continue; }
  for (const item of p.items) {
    const got = res.items?.find((x) => x.id === item.id);
    const ok = got && item.expect.includes(got.verdict);
    total++; if (ok) pass++;
    console.log(`${ok ? '✓' : '✗'} ${p.who} · ${item.name}: ${got?.verdict ?? 'no answer'} (want ${item.expect.join(' or ')})`);
    console.log(`    “${got?.explanation ?? ''}”${got?.followUpQuestion ? `  Q: ${got.followUpQuestion}` : ''}`);
  }
}
console.log(`\n${pass}/${total} as expected`);
