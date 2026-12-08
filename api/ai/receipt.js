// Vercel function: POST /api/ai/receipt (logic in server/ai.mjs)
import { readReceipt } from '../../server/ai.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const r = await readReceipt(req.body, req.headers.authorization);
  res.status(r.status).json(r.json);
}
