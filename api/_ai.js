// NOOR · camada de inteligência com vários provedores e reserva automática.
// Ordem: Google Gemini (gratuito para texto, visão e voz) → fal.ai → Pollinations (texto, sem chave).
// O site nunca mostra o motivo técnico: só /api/status mostra o diagnóstico.
import { falKey, motivo } from './_fal.js';
import edge from 'msedge-tts';

const limpa = v => String(v || '').trim().replace(/^['"]|['"]$/g, '').trim();
export function geminiKey() {
  const e = process.env;
  for (const n of ['GEMINI_API_KEY', 'GOOGLE_API_KEY', 'GOOGLE_GENERATIVE_AI_API_KEY', 'GEMINI_KEY', 'GEMINI'])
    if (e[n] && String(e[n]).trim()) return limpa(e[n]);
  const k = Object.keys(e).find(k => /gemini/i.test(k) && /^AIza/.test(limpa(e[k])));
  return k ? limpa(e[k]) : '';
}
export const temIA = () => !!(geminiKey() || falKey());

const G = 'https://generativelanguage.googleapis.com/v1beta/models/';
const TXT_MODELS = () => [process.env.GEMINI_MODEL, 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash'].filter(Boolean);

async function gemini(model, body) {
  const r = await fetch(G + model + ':generateContent', {
    method: 'POST',
    headers: { 'x-goog-api-key': geminiKey(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(`Gemini ${model} ${r.status}: ${String(d?.error?.message || '').slice(0, 160)}`); e.status = r.status; throw e; }
  return d;
}

// baixa uma imagem (URL ou data URI) e devolve {mimeType, data base64}
export async function inline(src) {
  if (src.startsWith('data:')) { const m = src.match(/^data:([^;]+);base64,(.*)$/); return { mimeType: m[1], data: m[2] }; }
  const r = await fetch(src); if (!r.ok) throw new Error('imagem ' + r.status);
  const b = Buffer.from(await r.arrayBuffer());
  const mt = r.headers.get('content-type') || (src.endsWith('.webp') ? 'image/webp' : src.endsWith('.png') ? 'image/png' : 'image/jpeg');
  return { mimeType: mt.split(';')[0], data: b.toString('base64') };
}

// mensagens no formato OpenAI → resposta em texto, tentando cada provedor
export async function chat(messages, { max_tokens = 400, temperature = 0.6 } = {}) {
  const falhas = [];
  if (geminiKey()) {
    const sys = messages.filter(m => m.role === 'system').map(m => m.content).join('\n');
    const contents = [];
    for (const m of messages.filter(m => m.role !== 'system')) {
      const parts = [];
      if (typeof m.content === 'string') parts.push({ text: m.content });
      else for (const p of m.content) {
        if (p.type === 'text') parts.push({ text: p.text });
        if (p.type === 'image_url') parts.push({ inlineData: await inline(p.image_url.url) });
      }
      contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts });
    }
    const body = { contents, generationConfig: { maxOutputTokens: Math.max(max_tokens, 256) * 4, temperature, thinkingConfig: { thinkingBudget: 0 } } };
    if (sys) body.systemInstruction = { parts: [{ text: sys }] };
    for (const model of TXT_MODELS()) {
      try {
        let d;
        try { d = await gemini(model, body); }
        catch (e) { if (e.status === 400) { const b2 = { ...body, generationConfig: { maxOutputTokens: body.generationConfig.maxOutputTokens, temperature } }; d = await gemini(model, b2); } else throw e; }
        const t = (d?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
        if (t) return t;
        falhas.push(model + ': vazio');
      } catch (e) { falhas.push(e.message); if (e.status === 401 || e.status === 403) break; }
    }
  }
  if (falKey()) {
    try {
      const r = await fetch('https://fal.run/openrouter/router/openai/v1/chat/completions', {
        method: 'POST', headers: { Authorization: `Key ${falKey()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: process.env.FAL_LLM || 'google/gemini-2.5-flash', messages, max_tokens, temperature })
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { const t = d?.choices?.[0]?.message?.content; if (t) return t; }
      falhas.push('fal: ' + motivo(r.status, d));
    } catch (e) { falhas.push('fal: ' + e.message); }
  }
  // reserva sem chave (somente texto)
  if (!messages.some(m => Array.isArray(m.content))) {
    try {
      const r = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'openai', messages, max_tokens, temperature, private: true })
      });
      const d = await r.json().catch(() => ({}));
      const t = d?.choices?.[0]?.message?.content;
      if (r.ok && t) return t;
      falhas.push('pollinations ' + r.status);
    } catch (e) { falhas.push('pollinations: ' + e.message); }
  }
  const e = new Error(falhas.join(' | ') || 'nenhum provedor configurado'); e.falhas = falhas; throw e;
}

// voz feminina natural → {audio: dataURI ou URL}
function wav(pcm, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

// voz neural da Microsoft (gratuita, sem chave): feminina, natural, pt-BR
export async function vozEdge(texto, voz = process.env.EDGE_VOZ || 'pt-BR-ThalitaMultilingualNeural') {
  const { MsEdgeTTS, OUTPUT_FORMAT } = edge;
  const esc = String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const curto = /^\s*(nur|noor)\.?\s*$/i.test(String(texto));
  const fala = async (entrada, opts) => {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voz, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(entrada, opts);
    const partes = [];
    await new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error('edge tempo')), 20000);
      audioStream.on('data', c => partes.push(c));
      audioStream.on('end', () => { clearTimeout(t); ok(); });
      audioStream.on('close', () => { clearTimeout(t); ok(); });
      audioStream.on('error', e => { clearTimeout(t); no(e); });
    });
    try { tts.close(); } catch (e) {}
    const b = Buffer.concat(partes);
    if (b.length < 1500) throw new Error('edge sem áudio');
    return b;
  };
  const opts = { rate: curto ? '-12%' : '-10%', pitch: '-3Hz', volume: '-12%' };
  // em espanhol o r de "Nur" sai curto e audível, como deve ser
  const ssml = curto ? '<lang xml:lang="es-ES">Nur.</lang>' : esc.replace(/\bNur\b/g, '<lang xml:lang="es-ES">Nur</lang>');
  let b;
  try { b = await fala(ssml, opts); }
  catch (e) {
    if (curto) { const sv = voz; voz = 'es-ES-ElviraNeural'; try { b = await fala('Nur.', opts); } finally { voz = sv; } }
    else b = await fala(esc, opts);
  }
  return { audio: 'data:audio/mpeg;base64,' + b.toString('base64'), fonte: 'microsoft ' + voz };
}

export async function voz(texto) {
  texto = String(texto).replace(/\bNOOR\b|\bNoor\b/g, 'Nur').replace(/"/g, '');
  const falhas = [];
  try { return await vozEdge(texto); } catch (e) { falhas.push('edge: ' + e.message); }
  if (geminiKey()) {
    const voice = process.env.GEMINI_VOZ || 'Despina';
    const fala = `Diga em português do Brasil, com voz feminina elegante, serena e acolhedora: ${texto}`;
    for (const model of [process.env.GEMINI_TTS, 'gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-pro-preview-tts'].filter(Boolean)) {
      try {
        const d = await gemini(model, { contents: [{ parts: [{ text: fala }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } });
        const part = (d?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data);
        if (part) {
          const raw = Buffer.from(part.inlineData.data, 'base64');
          const mt = part.inlineData.mimeType || '';
          if (/wav|mpeg|mp3|ogg/.test(mt)) return { audio: `data:${mt.split(';')[0]};base64,${part.inlineData.data}` };
          const rate = +(mt.match(/rate=(\d+)/) || [])[1] || 24000;
          return { audio: 'data:audio/wav;base64,' + wav(raw, rate).toString('base64') };
        }
        falhas.push(model + ': sem áudio');
      } catch (e) { falhas.push(e.message); if (e.status === 401 || e.status === 403) break; }
    }
  }
  // reserva sem chave: vozes femininas da OpenAI servidas pela Pollinations
  for (const voice of ['shimmer', 'nova']) {
    try {
      const r = await fetch(`https://text.pollinations.ai/${encodeURIComponent('Leia exatamente este texto, em português do Brasil, com voz calma e elegante: ' + texto)}?model=openai-audio&voice=${voice}`);
      const ct = r.headers.get('content-type') || '';
      if (r.ok && /audio/.test(ct)) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 2000) return { audio: `data:${ct.split(';')[0]};base64,${b.toString('base64')}`, fonte: 'openai ' + voice }; }
      falhas.push('pollinations ' + voice + ' ' + r.status);
    } catch (e) { falhas.push('pollinations: ' + e.message); }
  }
  if (falKey()) {
    try {
      const r = await fetch(`https://fal.run/${process.env.VOZ_MODELO || 'fal-ai/kokoro/brazilian-portuguese'}`, {
        method: 'POST', headers: { Authorization: `Key ${falKey()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: texto, voice: process.env.VOZ_NOME || 'pf_dora', speed: 1 })
      });
      const d = await r.json().catch(() => ({}));
      const url = d?.audio?.url || d?.audio_url || (typeof d?.audio === 'string' ? d.audio : '');
      if (r.ok && url) return { audio: url };
      falhas.push('fal voz: ' + motivo(r.status, d));
    } catch (e) { falhas.push('fal voz: ' + e.message); }
  }
  const e = new Error(falhas.join(' | ') || 'nenhum provedor de voz'); throw e;
}

// provador: imagens (data URI ou URL) + prompt → {imagem}
export async function editarImagem(prompt, imagens) {
  const falhas = [];
  if (geminiKey()) {
    let parts;
    try { parts = [{ text: prompt }, ...(await Promise.all(imagens.map(async s => ({ inlineData: await inline(s) }))))]; }
    catch (e) { falhas.push('baixar imagens: ' + e.message); }
    if (parts) for (const model of [process.env.GEMINI_IMG, 'gemini-2.5-flash-image', 'gemini-2.5-flash-image-preview', 'gemini-3-pro-image-preview'].filter(Boolean)) {
      try {
        const d = await gemini(model, { contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE', 'TEXT'], imageConfig: { aspectRatio: '2:3' } } });
        const p = (d?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data);
        if (p) return { imagem: `data:${p.inlineData.mimeType || 'image/png'};base64,${p.inlineData.data}` };
        falhas.push(model + ': sem imagem');
      } catch (e) {
        if (e.status === 400 && /imageConfig|aspect/i.test(e.message)) {
          try { const d = await gemini(model, { contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE', 'TEXT'] } }); const p = (d?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data); if (p) return { imagem: `data:${p.inlineData.mimeType || 'image/png'};base64,${p.inlineData.data}` }; } catch (e2) { falhas.push(e2.message); }
        } else falhas.push(e.message);
        if (e.status === 401 || e.status === 403) break;
      }
    }
  }
  if (falKey()) {
    try {
      const r = await fetch(`https://fal.run/${process.env.FAL_MODEL || 'fal-ai/nano-banana/edit'}`, {
        method: 'POST', headers: { Authorization: `Key ${falKey()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, image_urls: imagens, num_images: 1, output_format: 'jpeg', aspect_ratio: '2:3', sync_mode: true })
      });
      const d = await r.json().catch(() => ({}));
      const url = d?.images?.[0]?.url;
      if (r.ok && url) return { imagem: url };
      falhas.push('fal imagem: ' + motivo(r.status, d));
    } catch (e) { falhas.push('fal imagem: ' + e.message); }
  }
  const e = new Error(falhas.join(' | ') || 'nenhum provedor de imagem'); throw e;
}

// mensagens elegantes para o site
export const GENTIL = {
  provador: 'Nosso provador está atendendo muitas clientes agora. Tente novamente em alguns instantes, ou agende uma prova no ateliê.',
  voz: '',
  concierge: 'Estou finalizando um atendimento. Se preferir, posso já reservar um horário no ateliê para você.',
  lente: 'A lente está se preparando para esta peça. Tente novamente em instantes.',
  muitas: 'Um instante, por favor. Tente novamente em alguns minutos.'
};
