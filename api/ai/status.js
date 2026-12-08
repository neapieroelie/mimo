// Vercel function: GET /api/ai/status (logic in server/ai.mjs)
import { aiStatus } from '../../server/ai.mjs';

export default function handler(_req, res) {
  res.setHeader('cache-control', 'no-store');
  res.status(200).json(aiStatus());
}
