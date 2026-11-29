# NOOR Atelier · Guia completo do site

Este pacote contém o site inteiro da NOOR Atelier exatamente como está publicado: páginas, estilos, scripts, imagens, vídeo, música, catálogo, funções de servidor e configuração. Nada foi omitido, exceto as chaves de IA, que ficam só nas variáveis de ambiente da Vercel.

Repositório de origem: github.com/fesulzbacher-dotcom/noor-site-2 (branch main). Publicação: Vercel, conectada ao repositório (cada push publica sozinho).

## Como rodar e publicar

1. Site estático em HTML, CSS e JavaScript puro, sem framework e sem etapa de build.
2. Funções de servidor em `/api` (Node 18+, módulos ES, padrão de Serverless Functions da Vercel). Arquivos que começam com `_` são utilitários e não viram rota.
3. Dependência única: `msedge-tts` (voz). Está em `package.json`; a Vercel instala sozinha.
4. Para testar localmente: `npx vercel dev` na pasta. Abrindo só o `index.html` em `localhost`, o site roda em modo prévia (sem chamar as funções de IA).
5. Para publicar: subir a pasta num repositório GitHub e importar na Vercel.

## Variáveis de ambiente (Vercel, Settings, Environment Variables)

Todas são opcionais; o site funciona sem elas, com mensagens elegantes no lugar da IA. Depois de criar ou mudar uma variável, é preciso fazer Redeploy.

| Variável | Para que serve |
|---|---|
| `GEMINI_API_KEY` | Google Gemini: concierge, lente (visão) e voz de reserva. Gratuito para texto, visão e voz. Imagem do provador só com faturamento ativo. |
| `FAL_KEY` | fal.ai: reserva para concierge, lente, voz e imagem do provador (precisa de crédito). |
| `EDGE_VOZ` | Troca a voz principal. Padrão: `pt-BR-ThalitaMultilingualNeural`. |
| `GEMINI_MODEL`, `GEMINI_TTS`, `GEMINI_IMG`, `GEMINI_VOZ` | Trocam os modelos e a voz do Gemini. |
| `FAL_MODEL`, `FAL_LLM`, `VOZ_MODELO`, `VOZ_NOME` | Trocam os modelos do fal.ai. |

Diagnóstico: abrir `/api/status` (e `/api/status?voz` para testar a voz). Mostra quais chaves foram encontradas e qual provedor respondeu. O site em si nunca mostra erro técnico ao visitante.

## Mapa dos arquivos

### Raiz
- `index.html` — todas as seções da página, na ordem: abertura (vídeo), 01 Editorial, 02 Primeira Luz, 03 Antes do Sim, 04 Joalheria, 05 Bolsas, 06 Western Couture, 07 Provador de Luz, A Casa, 08 Rotas de Luz, Encerramento. Também o cabeçalho, o menu, a música e o visor da lente.
- `demo.css` — estilo principal. Os blocos no final do arquivo são os ajustes mais recentes e têm prioridade (usam `!important`). Inclui: cabeçalho transparente, uma tela por seção (`height:100svh`), títulos compactos `.pgh`, editorial em leque, vitrines, provador em painel, lupa do Brasil, assinatura e luzes dos postes.
- `hud.css` + `hud.js` — a lente: pontos discretos sobre a foto; ao tocar num ponto, a foto aproxima o detalhe e abre uma caixa translúcida com título, texto e etiquetas. Função global `window.NoorHUD(stage, spots)`.
- `main.js` — lógica principal: música, pronúncia do "Nur", abertura, editorial em leque (`lay()`), lente em qualquer foto (`openLens`), Primeira Luz (perguntas que levam à agenda), Antes do Sim (capítulos), Western, Bolsas e Joalheria, Provador (painel, catálogo, envio, prova virtual gratuita de reserva), fechamento com luzes nos postes e assinatura.
- `lens-data.js` — pontos da lente das 16 fotos do editorial (`window.NOOR_ED`).
- `concierge.js` + `concierge.css` — concierge: orbe com rede neural, saudação por horário (madrugada conta como bom dia), respostas com IA (`/api/concierge`) com respostas prontas de reserva, voz (`/api/voz`), agenda em 5 passos com confirmação por WhatsApp e calendário, botão de WhatsApp (constante `WA_NUMERO` no topo do bloco, ainda vazia; colocar o número com 55 e DDD).
- `globe.js` — Rotas de Luz em three.js r128: holograma plano (padrão) ou globo, rotas saindo de São Paulo como fio de LED fino com a luz correndo por dentro (shader), etiquetas das cidades e lupa do Brasil com as rotas nacionais.
- `tech.js` — abertura de sistema e efeito de embaralhar títulos.
- `package.json` — módulo ES e dependência `msedge-tts`.
- `LEIA-ME.txt` — instruções antigas de publicação (fal.ai) e notas.

### Pastas
- `api/` — funções de servidor:
  - `_ai.js` — camada de IA com reservas automáticas. Texto e visão: Gemini → fal → Pollinations. Voz: Microsoft Edge neural (gratuita, sem chave) → Gemini TTS → OpenAI via Pollinations → fal. Imagem: Gemini (com faturamento) → fal. Também as mensagens elegantes (`GENTIL`).
  - `_fal.js` — leitura da chave do fal, limite de uso por visitante e tradução dos erros.
  - `provador.js` — gera a imagem: com foto da cliente (rosto e ou corpo) veste a peça e os acessórios preservando rosto e corpo; sem foto, usa a própria modelo e troca só os acessórios escolhidos.
  - `concierge.js` — instrução da concierge (fatos da casa, nunca informar preço, prazo ou disponibilidade, marcador `[[AGENDA]]`).
  - `lente.js` — a IA lê uma foto do acervo e devolve os pontos da lente em JSON.
  - `voz.js` — devolve o áudio da fala (com cache).
  - `status.js` — diagnóstico.
- `img/` — fotos do site (webp em alta), vídeo de abertura `abertura.mp4`, música `musica.m4a`, mapa `terra.jpg`, joias `j-*`, bolsas `b-*` (com miniaturas `-t`), western `w-*`.
- `cat/` — acervo: `acervo.json` (id, nome, tipo, cores), miniaturas `cat/t/N.webp`, fotos grandes `cat/f/N.jpg`.
- `pecas/` — as três peças do editorial usadas no provador.
- `revisao/` — arte auxiliar.

## Decisões de design que devem ser mantidas

- Paleta escura com dourado e marfim; títulos em Cormorant Garamond, textos e números em Jost (números sempre retos, nunca no estilo antigo).
- Cabeçalho totalmente transparente; o menu tem caixa quase transparente, sem desfoque.
- Cada seção ocupa exatamente uma tela no celular; títulos pequenos à esquerda com numeração em sequência.
- Textos de leitura justificados; o endereço do encerramento centralizado.
- Editorial: foto grande centralizada, próximas páginas em leque, em preto e branco, à direita.
- Western: nenhuma escrita sobre a foto; detalhes só ao tocar (lente).
- "NOOR" se pronuncia "Nur", com calma.
- Voz da concierge: feminina, suave, natural e elegante. Nunca a voz robótica do sistema ou do Google.
- Antes do Sim só com fotos de noivas aprovadas. Não trocar fotos sem aprovação.
- Áreas de Western, Bolsas e Joalheria são estudos de coleção (avisos no rodapé de cada uma).

## Pendências conhecidas

- Número do WhatsApp do ateliê (`WA_NUMERO` em `concierge.js`).
- Chave `GEMINI_API_KEY` na Vercel (voz e IA melhores, gratuito).
- Crédito no fal.ai ou faturamento no Gemini para o provador gerar imagens. Sem isso, a prova virtual gratuita de reserva (modelos abertos IDM VTON e Kolors no Hugging Face, chamados do navegador) funciona só com foto de corpo inteiro e não troca acessórios.
- Terceira foto de noiva para o Antes do Sim, se desejado.
