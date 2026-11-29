// Utilitário comum: lê a chave do fal.ai (aceita nomes parecidos, caso tenha sido salva com outro nome)
export function falKey() {
  const env = process.env;
  const nomes = ['FAL_KEY', 'FAL_API_KEY', 'FALKEY', 'FALL_KEY', 'FAL_AI_KEY', 'FAL'];
  for (const n of nomes) if (env[n] && String(env[n]).trim()) return String(env[n]).trim();
  // última tentativa: qualquer variável que comece com FAL
  const k = Object.keys(env).find(k => /^fal/i.test(k) && String(env[k]).includes(':'));
  return k ? String(env[k]).trim() : '';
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
  if (!r.ok) throw new Error('llm ' + r.status + ' ' + JSON.stringify(d).slice(0, 300));
  return d?.choices?.[0]?.message?.content || '';
}
