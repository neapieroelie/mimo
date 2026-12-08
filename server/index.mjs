// Mimo AI proxy for local development — keeps the API key on the server, never in
// the browser. The logic lives in ./ai.mjs, shared with the Vercel functions (api/).
//
//   GET  /api/ai/status   → { live: boolean, model }
//   POST /api/ai/receipt  → read a receipt photo into structured items
//   POST /api/ai/assess   → judge purchases from reflections + history
//
// Configure with a .env file (see .env.example). With no key the game runs
// in its clearly labelled demo mode instead.
//
// Privacy: receipt images are forwarded to the AI provider and then dropped.
// Nothing is written to disk and request bodies are never logged.

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { aiStatus, readReceipt, assess } from './ai.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);

const app = express();
app.use(express.json({ limit: '10mb' }));

// Tiny per-IP rate limit so a shared demo link can't burn through credits.
const hits = new Map();
app.use('/api/ai', (req, res, next) => {
  const now = Date.now();
  const ip = req.ip;
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 30) return res.status(429).json({ error: 'Too many requests — try again in a minute.' });
  recent.push(now);
  hits.set(ip, recent);
  next();
});

app.get('/api/ai/status', (_req, res) => res.json(aiStatus()));
app.post('/api/ai/receipt', async (req, res) => { const r = await readReceipt(req.body, req.get('authorization')); res.status(r.status).json(r.json); });
app.post('/api/ai/assess', async (req, res) => { const r = await assess(req.body, req.get('authorization')); res.status(r.status).json(r.json); });

// In production, serve the built game from the same origin.
if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, '..', 'dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(PORT, () => {
  const st = aiStatus();
  console.log(`Mimo AI proxy on http://localhost:${PORT}  —  ${st.live ? `LIVE (${st.model})${st.limit ? `, ${st.limit}/player/day` : ''}` : 'no API key: demo mode'}`);
});
