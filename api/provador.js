// NOOR · Provador de Luz
// Recebe a foto do rosto (e, se houver, a do corpo) e a peça escolhida,
// pede ao fal.ai a imagem da cliente vestindo a peça e devolve o endereço da imagem.
// A chave fica só na variável de ambiente FAL_KEY da Vercel. Nada é guardado pelo site,
// e sync_mode faz o fal.ai devolver a imagem direto, sem guardar no histórico.

export const config = { maxDuration: 60 };

const PECAS = {
  brocado: { arquivo: '/pecas/brocado.jpg', nome: 'black structured corset with a gold embroidered medallion skirt and gold tassels' },
  mare: { arquivo: '/pecas/mare.jpg', nome: 'deep red mermaid gown with a high embroidered neckline' },
  pedraria: { arquivo: '/pecas/pedraria.jpg', nome: 'black corset covered in jewel embroidery' }
};
const MODELO = process.env.FAL_MODEL || 'fal-ai/nano-banana/edit';
const MAX = 3_200_000; // tamanho máximo de cada foto em base64
const okImg = s => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(s) && s.length < MAX;

// limite simples por visitante: 6 imagens a cada 10 minutos por instância
const hits = new Map();
function limitado(ip) {
  const agora = Date.now(), janela = 10 * 60 * 1000;
  const lista = (hits.get(ip) || []).filter(t => agora - t < janela);
  lista.push(agora); hits.set(ip, lista);
  return lista.length > 6;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ erro: 'Use POST.' }); }
  if (!process.env.FAL_KEY) return res.status(500).json({ erro: 'O provador ainda não está ligado: falta a chave FAL_KEY na Vercel.' });

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  if (limitado(ip)) return res.status(429).json({ erro: 'Muitas tentativas seguidas. Tente de novo em alguns minutos.' });

  const { rosto, corpo, peca } = req.body || {};
  const p = PECAS[peca];
  if (!p) return res.status(400).json({ erro: 'Peça inválida.' });
  if (!okImg(rosto) && !okImg(corpo)) return res.status(400).json({ erro: 'Envie ao menos a foto do rosto.' });

  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const pecaUrl = `https://${host}${p.arquivo}`;

  const imagens = [];
  if (okImg(rosto)) imagens.push(rosto);
  if (okImg(corpo)) imagens.push(corpo);
  imagens.push(pecaUrl);

  const refs = okImg(rosto) && okImg(corpo)
    ? 'the woman whose face is in the first image and whose body shape is in the second image'
    : 'the woman in the first image';
  const prompt =
    `Create a photorealistic full-length fashion editorial photograph of ${refs}, wearing the exact garment shown in the last image (${p.nome}). ` +
    `Keep her face, identity, skin tone and hair exactly as in her photo. Reproduce the garment faithfully: cut, fabric, embroidery and colours. ` +
    `Elegant pose, soft warm light, luxury couture atelier setting with dark wood and candle light, vertical 2:3 framing, high detail. ` +
    `Do not change her face. Do not add text or logos.`;

  try {
    const r = await fetch(`https://fal.run/${MODELO}`, {
      method: 'POST',
      headers: { Authorization: `Key ${process.env.FAL_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, image_urls: imagens, num_images: 1, output_format: 'jpeg', aspect_ratio: '2:3', sync_mode: true })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error('fal', r.status, JSON.stringify(data).slice(0, 500));
      return res.status(502).json({ erro: 'O serviço de imagem não respondeu agora. Tente de novo.' });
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
