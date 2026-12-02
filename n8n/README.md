# Workflows do n8n

Dois fluxos prontos para importar. Eles fecham o ciclo que o app abre:
o `/onboarding` manda a voz para clonar, e o `/criar` manda o roteiro para virar vídeo.

| Arquivo | Dispara a partir de | Termina em |
| --- | --- | --- |
| `1-onboarding-clone.json` | `N8N_WEBHOOK_ONBOARDING` | `POST /api/webhooks/clone-ready` com o `voice_id` |
| `2-gerar-video.json` | `N8N_WEBHOOK_GENERATE_VIDEO` | `POST` no `callback_url` com a `final_video_url` |

O segundo workflow se divide em dois caminhos logo depois de gerar a narração, conforme o `video_type` que vem no webhook.

## Importar

1. No n8n: **Workflows → ⋮ → Import from File** e escolha o `.json`.
2. Abra o nó **Config** (é o primeiro depois do webhook) e preencha os valores.
3. **Save**, depois **Active**.
4. Abra o nó de webhook, copie a **Production URL** (não a de teste) e cole na
   variável correspondente do `.env.local` do app.
5. Reinicie o `npm run dev` — o Next só lê o `.env.local` ao subir.

## O que preencher no nó Config

**`1-onboarding-clone.json`**

| Campo | Valor |
| --- | --- |
| `app_base_url` | URL pública do app, sem barra no fim. Em dev, a URL do túnel |
| `webhook_secret` | o mesmo valor de `N8N_CALLBACK_SECRET` |
| `elevenlabs_api_key` | sua chave da ElevenLabs |

**`2-gerar-video.json`**

| Campo | Valor |
| --- | --- |
| `supabase_url` | `https://SEU-PROJETO.supabase.co` |
| `supabase_service_role_key` | service_role do Supabase (ignora RLS para subir o áudio) |
| `elevenlabs_api_key` | sua chave da ElevenLabs |
| `fal_api_key` | sua chave do fal.ai |
| `webhook_secret` | o mesmo valor de `N8N_CALLBACK_SECRET` |

O `callback_url` do segundo workflow **não** é configurado aqui: ele vem no corpo
do webhook, montado pelo app a partir de `NEXT_PUBLIC_SITE_URL`.

> As chaves ficam salvas dentro do JSON do workflow. Funciona e é o caminho mais
> curto para subir o MVP, mas o passo de endurecimento é movê-las para
> **Credentials** (Header Auth) ou para variáveis do n8n, e deixar o Config só com
> as URLs.

## Por que os dois respondem 200 antes de trabalhar

As Server Actions do app esperam no máximo **15 segundos** pelo webhook. Clonar voz
e renderizar lipsync levam muito mais que isso. Por isso o nó *Responder na hora*
devolve `200` logo depois do webhook, e o trabalho pesado continua em segundo plano.
Se você remover esse nó, o app vai estornar o crédito achando que o n8n caiu.

## Os dois caminhos do `2-gerar-video.json`

O tronco é comum: narração na ElevenLabs → upload no bucket `avatars` → URL assinada.
O nó **Preparar** calcula de uma vez o que os dois ramos usam (URL do áudio, prompt da
cena e duração). Aí o **Switch** olha o `video_type`.

### Ramo `clone` — um job

`fal-ai/sync-lipsync` recebe o vídeo base do onboarding e a narração, com
`sync_mode: loop`.

> **Não use `cut_off` aqui.** Ele corta o resultado no tamanho do *vídeo* e
> descarta o áudio que sobra. Com base de 15s e roteiro de até 25s, o final
> da fala — onde está a chamada para ação — some sem erro nenhum, e só se
> descobre assistindo. `loop` repete o vídeo base até o áudio acabar.

### Ramo `broll` — dois jobs em sequência

1. `bytedance/seedance-2.5/us/text-to-video` gera a cena vertical a partir do tema,
   com `aspect_ratio: "9:16"`, `resolution: "720p"` e `generate_audio: false` — sem
   esse último, a cena viria com som próprio competindo com a narração.
2. `fal-ai/ffmpeg-api/merge-audio-video` cola a narração na cena.

Cada job tem o seu próprio laço de espera, porque cada um tem a sua `status_url`.

**A duração da cena é calculada no nó Preparar**, a partir da contagem de palavras do
roteiro (≈2,6 palavras por segundo, mais 2s de folga), limitada entre 5 e 30 segundos.
30s é o teto do Seedance. Como o app já limita o roteiro a 400 caracteres (~25s), a
narração cabe — mas se você aumentar esse limite no app, o áudio passa a ficar mais
longo que a cena.

### O prompt da cena

Sai do campo `topic` que o usuário digitou em `/criar` (com o título como reserva),
dentro de um molde em inglês que pede cena real, luz natural, câmera suave e **sem
texto na tela**. Está no nó *Preparar*, campo `cena_prompt` — é o primeiro lugar a
mexer se as cenas não estiverem saindo com a cara que você quer.

## A armadilha do fal.ai

A fila do fal.ai tem três status: `IN_QUEUE`, `IN_PROGRESS` e `COMPLETED`. **Não existe
`FAILED`.** Quando o job falha, o status vem `COMPLETED` mesmo assim, com um campo
`error` e sem `video.url`.

Por isso existe o nó *Veio video?* depois de buscar o resultado. Sem ele, uma falha
viraria um callback de sucesso com `final_video_url` vazio — a rota `/api/webhooks/video-ready`
recusaria com 400 e o vídeo ficaria **"Renderizando..."** para sempre no painel.

## Testando em desenvolvimento

O n8n da Hostinger não enxerga o seu `localhost`. Suba um túnel e use a URL dele
tanto em `app_base_url` quanto em `NEXT_PUBLIC_SITE_URL`:

```bash
npx localtunnel --port 3000
```

Depois:

1. Faça o onboarding no app e acompanhe a execução em **Executions** no n8n.
2. Confirme no Supabase que `profiles.voice_id` foi preenchido — o banner
   *Configure seu Clone Digital* some sozinho no painel.
3. Gere um vídeo e acompanhe o laço de espera na execução.
4. Confirme que `videos.status` virou `completed` com a `final_video_url`.

## O que foi conferido na documentação, e o que não

Montei as chamadas lendo a documentação oficial da ElevenLabs e do fal.ai.
Confirmado nas páginas:

- `POST /v1/voices/add` é multipart com os campos `name`, `files`, `description`;
  a resposta traz `voice_id`.
- `POST /v1/text-to-speech/{voice_id}` aceita `text`, `model_id` e `voice_settings`;
  o formato do áudio vem do query param `output_format` (default `mp3_44100_128`),
  que é o que o workflow usa.
- `fal-ai/sync-lipsync` recebe `video_url`, `audio_url` e `sync_mode`, e devolve
  `{ video: { url } }`. A fila autentica com `Authorization: Key <chave>` e devolve
  `request_id`, `status_url` e `response_url`.
- `bytedance/seedance-2.5/us/text-to-video` aceita `prompt`, `duration` (4 a 30,
  como string), `aspect_ratio` (inclui `9:16`), `resolution` e `generate_audio`.
- `fal-ai/ffmpeg-api/merge-audio-video` recebe `video_url` e `audio_url` (e um
  `start_offset` opcional) e devolve `{ video: { url } }`.
- As URLs de status e resultado vêm na resposta do submit e **não devem ser
  montadas à mão**: para ids de vários segmentos elas usam só `owner/app`, e uma
  URL montada com o caminho completo responde 405.

Não confirmado nas páginas lidas, anotado aqui por honestidade:

- O header `xi-api-key` aparece documentado no endpoint de TTS, mas não na página do
  `/v1/voices/add`. É o header padrão da API da ElevenLabs e deve valer para os dois.
- A URL crua `https://queue.fal.run/fal-ai/sync-lipsync` segue a regra documentada
  (`queue.fal.run/<owner>/<app>`), mas os exemplos da doc usam outro modelo.
- Se `eleven_multilingual_v2` continua sendo a melhor escolha para português do
  Brasil. É o default da API hoje; vale comparar com os modelos de `GET /v1/models`.

**Nenhum dos dois workflows foi executado contra as APIs reais** — não tenho suas
chaves. A primeira execução de cada um merece ser acompanhada em **Executions**.

## Limitações conhecidas

- **A cena do b-roll é uma só.** Um roteiro de 25s vira um único plano gerado, não
  uma sequência de cortes. Para cortar mais, o caminho é gerar N cenas curtas e
  concatenar antes do merge — mais chamadas, mais custo, mais tempo de fila.
- **`start_offset` do merge não é usado.** A narração começa junto com a cena. Se
  quiser um respiro no início, é esse o campo.
