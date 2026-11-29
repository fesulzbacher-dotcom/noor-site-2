// NOOR · voz da concierge: Gemini (voz feminina natural) com reserva no fal.ai
import { limitado } from './_fal.js';
import { voz } from './_ai.js';
export const config = { maxDuration: 40 };
const cache = new Map();
export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({}); }
  const texto = String((req.body || {}).texto || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  if (!texto) return res.status(400).json({});
  if (cache.has(texto)) return res.status(200).json({ audio: cache.get(texto) });
  if (limitado(req, 50, 10)) return res.status(429).json({});
  try {
    const { audio } = await voz(texto);
    if (texto.length < 400 && cache.size < 80) cache.set(texto, audio);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ audio });
  } catch (e) { console.error('voz', e.message); return res.status(503).json({}); }
}
