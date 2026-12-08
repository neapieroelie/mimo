// Vercel function: POST /api/ai/assess (logic in server/ai.mjs)
import { assess } from '../../server/ai.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const r = await assess(req.body, req.headers.authorization);
  res.status(r.status).json(r.json);
}
