// NOOR · lente: a inteligência olha a foto e encontra sozinha os detalhes da peça
import { falKey, SEM_CHAVE, limitado, chat } from './_fal.js';

export const config = { maxDuration: 40 };

const PEDIDO = `Você é a lente de uma casa de alta costura. Observe a foto e encontre de 3 a 5 detalhes de moda visíveis (tecido, bordado, corte, acessórios, joias, acabamentos).
Responda SOMENTE com JSON válido, sem texto antes ou depois, no formato:
{"titulo":"nome curto e elegante da peça","spots":[{"x":0-100,"y":0-100,"t":"nome do detalhe (até 4 palavras)","d":"uma frase elegante em português do Brasil, sem hífens, descrevendo o que se vê","tags":["ATÉ","DUAS"]}]}
x e y são a posição do detalhe em porcentagem da largura e da altura da foto, exatamente sobre o detalhe. Descreva só o que realmente aparece. Não invente marcas, preços nem números.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ erro: 'Use POST.' }); }
  if (!falKey()) return res.status(500).json({ erro: SEM_CHAVE });
  if (limitado(req, 20, 10)) return res.status(429).json({ erro: 'Muitas leituras seguidas.' });
  let caminho = String((req.body || {}).imagem || '').replace(/^\.?\/?/, '/');
  if (!/^\/(cat\/f\/\d{1,3}\.jpg|img\/[a-z]+\.webp|pecas\/[a-z]+\.jpg)$/.test(caminho)) return res.status(400).json({ erro: 'Imagem inválida.' });
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  try {
    const txt = await chat([{ role: 'user', content: [{ type: 'text', text: PEDIDO }, { type: 'image_url', image_url: { url: `https://${host}${caminho}` } }] }], { max_tokens: 700, temperature: 0.3 });
    const m = String(txt).match(/\{[\s\S]*\}/);
    const j = m ? JSON.parse(m[0]) : null;
    const spots = (j?.spots || []).filter(s => s && isFinite(s.x) && isFinite(s.y) && s.t).slice(0, 5).map(s => ({
      x: Math.max(3, Math.min(97, +s.x)), y: Math.max(3, Math.min(97, +s.y)),
      t: String(s.t).slice(0, 40), d: String(s.d || '').slice(0, 200),
      tags: Array.isArray(s.tags) ? s.tags.slice(0, 2).map(t => String(t).toUpperCase().slice(0, 18)) : []
    }));
    if (!spots.length) return res.status(502).json({ erro: 'A lente não encontrou detalhes nesta foto.' });
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.status(200).json({ titulo: String(j.titulo || '').slice(0, 60), spots });
  } catch (e) { console.error(e); return res.status(502).json({ erro: e.falStatus ? e.message : 'A lente não conseguiu ler agora.' }); }
}
