// NOOR · Provador de Luz
// Recebe a foto do rosto (e, se houver, a do corpo), a peça e os acessórios escolhidos,
// pede ao fal.ai a imagem da cliente vestindo tudo e devolve a imagem.
// A chave fica só na variável de ambiente FAL_KEY da Vercel. Nada é guardado pelo site,
// e sync_mode faz o fal.ai devolver a imagem direto, sem guardar no histórico.
import { falKey, SEM_CHAVE, limitado } from './_fal.js';

export const config = { maxDuration: 60 };

const EDITORIAL = {
  brocado: 'black structured corset with a gold embroidered medallion skirt and gold tassels',
  mare: 'deep red mermaid gown with a high embroidered lace neckline',
  pedraria: 'black corset covered in multicolour jewel embroidery'
};
const MODELO = process.env.FAL_MODEL || 'fal-ai/nano-banana/edit';
const MAX = 3_200_000;
const okImg = s => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(s) && s.length < MAX;
const idOk = s => typeof s === 'string' && /^(ed:[a-z]+|cat:\d{1,3})$/.test(s);

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ erro: 'Use POST.' }); }
  if (!falKey()) return res.status(500).json({ erro: SEM_CHAVE });
  if (limitado(req, 6, 10)) return res.status(429).json({ erro: 'Muitas tentativas seguidas. Tente de novo em alguns minutos.' });

  const { rosto, corpo, peca, acessorios } = req.body || {};
  if (!idOk(peca)) return res.status(400).json({ erro: 'Escolha a peça.' });
  if (!okImg(rosto) && !okImg(corpo)) return res.status(400).json({ erro: 'Envie ao menos a foto do rosto.' });
  const extras = Array.isArray(acessorios) ? acessorios.filter(idOk).slice(0, 3) : [];

  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const base = `https://${host}`;
  let catalogo = [];
  try { catalogo = await (await fetch(`${base}/cat/acervo.json`)).json(); } catch (e) { catalogo = []; }
  const info = id => {
    if (id.startsWith('ed:')) { const k = id.slice(3); return EDITORIAL[k] ? { url: `${base}/pecas/${k}.jpg`, nome: EDITORIAL[k] } : null; }
    const n = +id.slice(4), c = catalogo.find(x => x.id === n);
    return c ? { url: `${base}/cat/f/${n}.jpg`, nome: `${c.t} "${c.n}"` } : null;
  };
  const p = info(peca);
  if (!p) return res.status(400).json({ erro: 'Peça não encontrada.' });
  const acc = extras.map(info).filter(Boolean);

  const imagens = [];
  const temRosto = okImg(rosto), temCorpo = okImg(corpo);
  if (temRosto) imagens.push(rosto);
  if (temCorpo) imagens.push(corpo);
  const iPeca = imagens.length + 1;
  imagens.push(p.url);
  acc.forEach(a => imagens.push(a.url));

  const quem = temRosto && temCorpo
    ? 'the woman whose face is in image 1 and whose body is in image 2'
    : temRosto ? 'the woman whose face is in image 1' : 'the woman in image 1';
  const accTxt = acc.length
    ? ` She also wears/carries: ${acc.map((a, i) => `${a.nome} (image ${iPeca + 1 + i})`).join('; ')}, reproduced faithfully.`
    : '';
  const prompt =
    `Create one photorealistic full-length fashion photograph of ${quem}, wearing the exact garment from image ${iPeca} (${p.nome}).${accTxt} ` +
    `STRICT RULES: keep her face 100% identical to her photo: same facial structure, eyes, nose, lips, skin tone, freckles, makeup level and hair; never beautify, slim or alter her features. ` +
    (temCorpo ? `Keep her body exactly as in image 2: same proportions, height, weight and shape; do not slim or reshape her. ` : `Give her a natural body consistent with her face and photo; do not idealize it. `) +
    `Copy the garment and accessories exactly: cut, fabric, colour, embroidery and details, fitted naturally to her body. ` +
    `Setting: elegant couture atelier with warm soft light, vertical 2:3 framing, sharp focus, high detail. No text, no logos, no extra people.`;

  try {
    const r = await fetch(`https://fal.run/${MODELO}`, {
      method: 'POST',
      headers: { Authorization: `Key ${falKey()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, image_urls: imagens, num_images: 1, output_format: 'jpeg', aspect_ratio: '2:3', sync_mode: true })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error('fal', r.status, JSON.stringify(data).slice(0, 500));
      const msg = r.status === 401 || r.status === 403 ? 'A chave do fal.ai foi recusada. Confira a chave na Vercel.' : r.status === 402 || r.status === 429 ? 'Sem crédito no fal.ai ou limite atingido. Confira em fal.ai/dashboard/billing.' : 'O serviço de imagem não respondeu agora. Tente de novo.';
      return res.status(502).json({ erro: msg });
    }
    const url = data?.images?.[0]?.url;
    if (!url) return res.status(502).json({ erro: 'A imagem não veio. Tente com outra foto.' });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ imagem: url });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ erro: 'Falha ao gerar a imagem. Tente de novo.' });
  }
}
