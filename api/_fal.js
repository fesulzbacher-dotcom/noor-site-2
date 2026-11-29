// Utilitário comum: lê a chave do fal.ai (aceita nomes parecidos, caso tenha sido salva com outro nome)
const limpa = v => String(v).trim().replace(/^['"]|['"]$/g, '').replace(/^Key\s+/i, '').trim();
export function falKey() {
  const env = process.env;
  const nomes = ['FAL_KEY', 'FAL_API_KEY', 'FALKEY', 'FALL_KEY', 'FAL_AI_KEY', 'FAL'];
  for (const n of nomes) if (env[n] && String(env[n]).trim()) return limpa(env[n]);
  // última tentativa: qualquer variável que comece com FAL
  const k = Object.keys(env).find(k => /^fal/i.test(k) && String(env[k]).includes(':'));
  return k ? limpa(env[k]) : '';
}
export const SEM_CHAVE = 'A chave do fal.ai não chegou ao servidor. Na Vercel: Settings > Environment Variables, confira o nome FAL_KEY e depois faça Redeploy.';

// limite simples por visitante (por instância)
const hits = new Map();
export function limitado(req, max, minutos) {
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  const agora = Date.now(), janela = minutos * 60 * 1000, chave = ip + ':' + max;
  const lista = (hits.get(chave) || []).filter(t => agora - t < janela);
  lista.push(agora); hits.set(chave, lista);
  return lista.length > max;
}

// chamada ao modelo de linguagem via fal (compatível com OpenAI)
export async function chat(messages, { model = process.env.FAL_LLM || 'google/gemini-2.5-flash', max_tokens = 400, temperature = 0.6 } = {}) {
  const r = await fetch('https://fal.run/openrouter/router/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Key ${falKey()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, max_tokens, temperature })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(motivo(r.status, d)); e.falStatus = r.status; throw e; }
  return d?.choices?.[0]?.message?.content || '';
}

// traduz o erro do fal.ai para algo que dá para resolver
export function motivo(status, data) {
  const t = JSON.stringify(data || {}).toLowerCase();
  if (t.includes('balance') || t.includes('exhausted') || t.includes('locked') || status === 402) return 'O fal.ai recusou por falta de crédito. Coloque crédito em fal.ai/dashboard/billing.';
  if (status === 401 || t.includes('invalid') && t.includes('key') || t.includes('unauthorized')) return 'O fal.ai não reconheceu a chave. A chave completa tem duas partes separadas por dois pontos (:). Gere uma nova em fal.ai/dashboard/keys e cole inteira na Vercel.';
  if (status === 403) return 'O fal.ai bloqueou a conta ou a chave (' + (data && (data.detail || data.message) ? String(data.detail || data.message).slice(0, 120) : 'sem detalhe') + ').';
  if (status === 429) return 'Limite do fal.ai atingido. Tente de novo em instantes.';
  return 'O serviço não respondeu agora (' + status + '). Tente de novo.';
}
