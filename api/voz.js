// NOOR · voz da concierge (feminina, português do Brasil) via fal.ai
import { falKey, SEM_CHAVE, limitado, motivo } from './_fal.js';

export const config = { maxDuration: 30 };
const MODELO = process.env.VOZ_MODELO || 'fal-ai/kokoro/brazilian-portuguese';
const VOZ = process.env.VOZ_NOME || 'pf_dora';

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ erro: 'Use POST.' }); }
  if (!falKey()) return res.status(500).json({ erro: SEM_CHAVE });
  if (limitado(req, 40, 10)) return res.status(429).json({ erro: 'Muitas falas seguidas.' });
  let texto = String((req.body || {}).texto || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  if (!texto) return res.status(400).json({ erro: 'Sem texto.' });
  try {
    const r = await fetch(`https://fal.run/${MODELO}`, {
      method: 'POST',
      headers: { Authorization: `Key ${falKey()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: texto, voice: VOZ, speed: 1 })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('voz', r.status, JSON.stringify(d).slice(0, 300)); return res.status(502).json({ erro: motivo(r.status, d) }); }
    const url = d?.audio?.url || d?.audio_url || d?.audio_file?.url || (typeof d?.audio === 'string' ? d.audio : '');
    if (!url) return res.status(502).json({ erro: 'Voz sem áudio.' });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ audio: url });
  } catch (e) { console.error(e); return res.status(500).json({ erro: 'Falha na voz.' }); }
}
