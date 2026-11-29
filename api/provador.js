// NOOR · Provador de Luz
// Recebe a foto do rosto (e, se houver, a do corpo), a peça e os acessórios escolhidos,
// pede ao fal.ai a imagem da cliente vestindo tudo e devolve a imagem.
// A chave fica só na variável de ambiente FAL_KEY da Vercel. Nada é guardado pelo site,
// e sync_mode faz o fal.ai devolver a imagem direto, sem guardar no histórico.
import { limitado } from './_fal.js';
import { temIA, editarImagem, GENTIL } from './_ai.js';

export const config = { maxDuration: 90 };

const EDITORIAL = {
  brocado: 'black structured corset with a gold embroidered medallion skirt and gold tassels',
  mare: 'deep red mermaid gown with a high embroidered lace neckline',
  pedraria: 'black corset covered in multicolour jewel embroidery'
};
const MAX = 3_200_000;
const okImg = s => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(s) && s.length < MAX;
const idOk = s => typeof s === 'string' && /^(ed:[a-z]+|cat:\d{1,3}|ac:[a-z]-[a-z-]{1,24})$/.test(s);
const ACC_NOMES = { 'b-degrau': 'caramel suede and leather shoulder bag with stepped panel', 'b-eclipse': 'ivory and forest green sculpted round handbag', 'b-indigo': 'cobalt woven cylinder shoulder bag with black leather ends', 'b-tulipa': 'mustard leather drawstring bucket bag', 'b-onda': 'lilac linen bag with wave relief and wooden frame', 'b-no': 'storm blue leather knotted shoulder bag', 'b-bordeaux': 'burgundy suede top handle bag', 'b-infinito': 'cocoa leather handbag with gold, pearls and infinity clasp', 'b-champagne': 'champagne satin handbag with crystal handle and emerald cut crystal', 'b-escultura': 'sculptural burgundy leather bag with steel ring handle', 'b-perola': 'mother of pearl and gold minaudiere clutch', 'w-bota-raizes': 'cocoa suede western boots with champagne leaf embroidery', 'w-bota-aurora': 'ivory western boots with gold and crystal embroidery', 'w-chapeu-raizes': 'cocoa felt western hat with braided band and embroidered brim', 'w-chapeu-aurora': 'ivory felt western hat with crystal and gold embroidered brim' };

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ erro: 'Use POST.' }); }
  if (!temIA()) { console.error('provador: nenhuma chave de IA'); return res.status(503).json({ erro: GENTIL.provador }); }
  if (limitado(req, 6, 10)) return res.status(429).json({ erro: GENTIL.muitas });

  const { rosto, corpo, peca, acessorios } = req.body || {};
  if (!idOk(peca)) return res.status(400).json({ erro: 'Escolha a peça.' });
  const extras = Array.isArray(acessorios) ? acessorios.filter(idOk).slice(0, 3) : [];

  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const base = `https://${host}`;
  let catalogo = [];
  try { catalogo = await (await fetch(`${base}/cat/acervo.json`)).json(); } catch (e) { catalogo = []; }
  const info = id => {
    if (id.startsWith('ac:')) { const k = id.slice(3); return ACC_NOMES[k] ? { url: `${base}/img/${k}.webp`, nome: ACC_NOMES[k] } : null; }
    if (id.startsWith('ed:')) { const k = id.slice(3); return EDITORIAL[k] ? { url: `${base}/pecas/${k}.jpg`, nome: EDITORIAL[k] } : null; }
    const n = +id.slice(4), c = catalogo.find(x => x.id === n);
    return c ? { url: `${base}/cat/f/${n}.jpg`, nome: `${c.t} "${c.n}"` } : null;
  };
  const p = info(peca);
  if (!p) return res.status(400).json({ erro: 'Peça não encontrada.' });
  const acc = extras.map(info).filter(Boolean);

  const imagens = [];
  const temRosto = okImg(rosto), temCorpo = okImg(corpo);
  let prompt;
  if (!temRosto && !temCorpo) {
    // sem foto da cliente: usa a própria modelo e troca só os acessórios escolhidos
    imagens.push(p.url); acc.forEach(a => imagens.push(a.url));
    prompt = acc.length
      ? `Edit image 1. Keep the woman exactly as she is: same face, hair, body, pose, garment, lighting and background, pixel faithful. ` +
        `Replace any bag or accessory she is holding or wearing with: ${acc.map((a, i) => `${a.nome} (image ${i + 2})`).join('; ')}, reproduced faithfully in correct scale and natural position. ` +
        `If she has nothing to replace, add them naturally. Photorealistic, same framing, no text, no logos.`
      : `Recreate image 1 as a refined couture editorial photograph of the same woman wearing the same garment ${p.nome}, keeping face, body and garment identical. Warm atelier light, vertical framing, no text.`;
  } else {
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
    prompt =
      `Create one photorealistic full-length fashion photograph of ${quem}, wearing the exact garment from image ${iPeca} (${p.nome}).${accTxt} ` +
      `STRICT RULES: keep her face 100% identical to her photo: same facial structure, eyes, nose, lips, skin tone, freckles, makeup level and hair; never beautify, slim or alter her features. ` +
      (temCorpo ? `Keep her body exactly as in image 2: same proportions, height, weight and shape; do not slim or reshape her. ` : `Give her a natural body consistent with her face and photo; do not idealize it. `) +
      `Copy the garment and accessories exactly: cut, fabric, colour, embroidery and details, fitted naturally to her body. ` +
      `Setting: elegant couture atelier with warm soft light, vertical 2:3 framing, sharp focus, high detail. No text, no logos, no extra people.`;
  }

  try {
    const { imagem } = await editarImagem(prompt, imagens);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ imagem });
  } catch (e) {
    console.error('provador', e.message);
    return res.status(503).json({ erro: GENTIL.provador });
  }
}
