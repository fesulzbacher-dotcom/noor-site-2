// NOOR · diagnóstico (só para a equipe): abra /api/status
import { falKey } from './_fal.js';
import { geminiKey, chat, voz } from './_ai.js';
export const config = { maxDuration: 60 };
export default async function handler(req, res) {
  const g = geminiKey(), f = falKey();
  const info = {
    gemini: g ? 'chave encontrada (' + g.slice(0, 6) + '…)' : 'sem chave: crie GEMINI_API_KEY na Vercel',
    fal: f ? 'chave encontrada' : 'sem chave (opcional)'
  };
  try { const t = await chat([{ role: 'user', content: 'Responda só: ok' }], { max_tokens: 10 }); info.concierge_e_lente = 'funcionando (' + String(t).trim().slice(0, 20) + ')'; }
  catch (e) { info.concierge_e_lente = 'falhou: ' + e.message; }
  if (req.query && req.query.voz !== undefined) {
    try { const v = await voz('Olá'); info.voz = 'funcionando: ' + (v.fonte || (v.audio.startsWith('data:') ? 'gemini' : 'fal')); }
    catch (e) { info.voz = 'falhou: ' + e.message; }
  } else info.voz = 'abra /api/status?voz para testar';
  info.provador = g ? 'usa Gemini (imagem precisa de faturamento ativo no Google) e fal como reserva' : f ? 'usa fal (precisa de crédito)' : 'sem provedor';
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(info);
}
