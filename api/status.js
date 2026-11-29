// NOOR · diagnóstico: abra /api/status para ver se a chave do fal.ai está funcionando
import { falKey, chat } from './_fal.js';
export const config = { maxDuration: 20 };
export default async function handler(req, res) {
  const k = falKey();
  const info = { chave_encontrada: !!k, formato_ok: /^[^:\s]+:[^:\s]+$/.test(k), inicio: k ? k.slice(0, 6) + '…' : null };
  if (!k) return res.status(200).json({ ...info, resultado: 'Sem chave. Crie FAL_KEY em Settings > Environment Variables e faça Redeploy.' });
  try { await chat([{ role: 'user', content: 'Responda só: ok' }], { max_tokens: 5 }); return res.status(200).json({ ...info, resultado: 'Tudo certo: o fal.ai aceitou a chave.' }); }
  catch (e) { return res.status(200).json({ ...info, resultado: e.message }); }
}
