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
| `fal_api_key` | sua chave do fal.ai (só o ramo Clone usa) |
| `pixabay_api_key` | chave gratuita do Pixabay — aparece em pixabay.com/api/docs/ ao fazer login |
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
O nó **Preparar** calcula o que os dois ramos usam: URL do áudio, termo de busca da
cena e a duração estimada da narração. Aí o **Switch** olha o `video_type`.

### Ramo `clone` — um job pago

`fal-ai/sync-lipsync` recebe o vídeo base do onboarding e a narração, com
`sync_mode: loop`.

> **Não use `cut_off` aqui.** Ele corta o resultado no tamanho do *vídeo* e
> descarta o áudio que sobra. Com base mais curta que a narração, o final
> da fala — onde está a chamada para ação — some sem erro nenhum, e só se
> descobre assistindo. `loop` repete o vídeo base até o áudio acabar.

Custo medido: cerca de **US$ 0,20** por vídeo, com uns 4 minutos de fila.

### Ramo `broll` — sem fila e sem custo

1. **Pixabay** (`GET /api/videos/`) devolve clipes na hora, de graça.
2. **Escolher clipe** é um nó de código: pega o clipe mais curto que ainda cobre a
   narração e usa a rendição `medium` (~1920x1080), evitando o `large`, que costuma
   ser 4K — download lento e sem ganho nenhum depois do recorte.
3. **Juntar no servidor** chama `POST /api/render/merge` no próprio app, que roda
   ffmpeg dentro do container, recorta para 9:16, guarda o MP4 no Storage e devolve
   a URL assinada.

Nenhuma das duas etapas tem fila, então este ramo **não precisa de laço de espera**.

#### O recorte para 9:16 é nosso, não do acervo

A busca de vídeos do Pixabay **não tem parâmetro de orientação**, e o acervo é quase
todo horizontal. Filtrar por `height > width` devolveria vazio na maioria das buscas.

Então o ffmpeg resolve:

```
-vf scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280
```

Amplia até cobrir os dois lados e corta o excesso pelo centro. Funciona para clipe
horizontal e vertical, sem faixa preta. O custo é recodificar o vídeo — alguns
segundos de CPU por clipe, em vez da cópia direta.

#### Por que não geramos mais a cena com IA

A versão anterior usava `bytedance/seedance-2.5/us/text-to-video`. Funcionava, mas a
conta não fechava:

| | Custo por vídeo | Tempo |
| --- | --- | --- |
| Seedance (cena gerada) | **US$ 8,80** | ~11 min |
| Pixabay + ffmpeg próprio | **US$ 0** | segundos |

Com 10 b-rolls no plano Starter de R$ 97, o custo passava de US$ 88. Medido na
prática, não estimado.

A troca muda o produto: em vez de uma cena feita sob medida para o tema, é um clipe
real escolhido por palavra-chave. Para Reels isso costuma ficar melhor — mas é uma
decisão de produto, não só de custo.

#### O que a licença do Pixabay permite, e o que não

Confirmado nos termos:

- **Uso comercial é permitido**, inclusive dentro de produto pago.
- **Crédito é opcional.** Diferente do Pexels, os termos dizem expressamente que não
  é preciso creditar o autor nem o Pixabay. O nó *Escolher clipe* devolve `autor` e
  `pagina` mesmo assim, caso você queira exibir.
- **Distribuir o clipe "standalone" é proibido** — ou seja, entregar o arquivo em
  forma original, ou só redimensionado/cortado. Os próprios termos dizem que
  combinar com áudio, texto ou outros vídeos cria obra nova e sai dessa proibição.
  Juntar o clipe com a narração é exatamente esse caso.
- **Cópia em massa ou sistemática é proibida**, e os termos exigem **cache de 24h**
  das respostas da API.

As duas últimas merecem atenção conforme o produto crescer: um SaaS gerando centenas
de vídeos por dia baixa muitos clipes. Hoje não há cache implementado — cada geração
faz uma busca nova. Se o volume subir, o caminho é guardar o resultado da busca por
termo e, mais adiante, contratar um acervo com licença de distribuição (Storyblocks,
Artgrid) ou voltar à geração por IA num modelo mais barato.

Limite da API: 100 requisições por minuto, com `X-RateLimit-Remaining` na resposta.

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
- Pixabay: `GET https://pixabay.com/api/videos/`, com a chave no query param `key`
  (não em header). Aceita `q` (máx. 100 caracteres), `lang=pt`, `video_type`,
  `safesearch`, `order` e `per_page` até 200. **Não tem parâmetro de orientação.**
  Cada item traz `duration` e `videos` com exatamente quatro rendições nomeadas:
  `large`, `medium`, `small`, `tiny`, cada uma com `url`, `width`, `height` e `size`.
- O Pexels foi a primeira escolha, mas **a emissão de novas chaves está pausada**.
  Se abrirem de novo, vale comparar: o acervo deles tem mais vídeo vertical.
- As URLs de status e resultado vêm na resposta do submit e **não devem ser
  montadas à mão**: para ids de vários segmentos elas usam só `owner/app`, e uma
  URL montada com o caminho completo responde 405.

Não confirmado nas páginas lidas, anotado aqui por honestidade:

- O header `xi-api-key` aparece documentado no endpoint de TTS, mas não na página do
  `/v1/voices/add`. É o header padrão da API da ElevenLabs e deve valer para os dois.
- A URL crua `https://queue.fal.run/fal-ai/sync-lipsync` segue a regra documentada
  (`queue.fal.run/<owner>/<app>`), mas os exemplos da doc usam outro modelo.
- Como `stability` e `style` se comportam no `eleven_v4`. A doc descreve os campos
  em geral (`stability` 0.5 por padrão, `style` 0 e "exagero de personalidade"),
  mas não diz quais modelos aceitam cada um, nem se o v4 usa valores discretos.
  Os números abaixo saíram de leitura da doc e precisam de prova de ouvido.

Fora da documentação, medido em execução real:

- **A narração usa `eleven_v4`** (03/12/2026), não mais o `eleven_multilingual_v2`.
  A doc de modelos chama o v4 de "o mais rico em emoção" e o recomenda junto com o
  v2 para narração; a página de controles diz que ele é "um upgrade líquido sobre o
  v3" e que "a maioria dos usuários deve achar o v4 a melhor escolha". A troca foi
  feita porque a voz saía plana — o v2 é o modelo que prioriza manter o timbre
  igual por duas horas de narração, e esse não é o problema de um reel de 30s.
- Junto com o modelo mudaram os `voice_settings`: `stability` de 0.5 para 0.4
  (valor menor abre a faixa emocional), `style` de 0 para 0.35 (ênfase) e `speed`
  1.05, que antes nem era enviado. O `speed` vai de 0.7 a 1.2 e a doc avisa que
  extremos custam qualidade.
- O clone do usuário é IVC (instant voice clone). A doc avisa que **clones
  profissionais (PVC) não estão otimizados para o v3** e recomenda o v4 para eles;
  sobre IVC no v4 ela não diz nada. Se o timbre piorar, é aqui que se olha.

- `lipsync-1.8.0` e `lipsync-1.7.1` **não existem mais**; a API responde 422 pedindo
  `lipsync-1.9.0-beta`, que é o default. Não há escolha de modelo a fazer.
- Chave da ElevenLabs criada com escopo restrito responde 401 `missing_permissions`
  mesmo com o plano certo. Precisa de `text_to_speech` e `voices`.
- Voz vinda da Voice Library responde 402 no plano gratuito. Voz padrão funciona;
  clonar a própria voz exige plano pago.

**O ramo B-Roll nunca foi executado.** O ramo Clone já rodou de ponta a ponta. A
primeira execução do b-roll merece ser acompanhada em **Executions**, e há dois
pontos incertos: se a URL do `cdn.pixabay.com` pode ser baixada pelo nosso servidor
sem restrição, e se o acervo devolve algo decente para temas de nicho em português.

## Limitações conhecidas

- **Não há cache das buscas.** Os termos do Pixabay exigem cache de 24h e proíbem
  cópia sistemática. Com volume baixo passa; com volume alto, vira problema.
- **O clipe é um só.** Um roteiro de 25s vira um plano único, não uma sequência de
  cortes. Concatenar vários clipes é possível com o mesmo ffmpeg, e agora sem custo
  por chamada — é a evolução natural deste ramo.
- **A busca depende do tema ser visual.** "Acordo trabalhista" devolve escritório
  genérico; "aperto de mãos fechando acordo" devolve o que se espera. Vale orientar
  isso na interface de `/criar`.
- **O recorte central pode cortar o assunto.** Um clipe horizontal com o elemento
  principal na lateral perde esse elemento ao virar 9:16. Não há deteção de assunto.
- **ffmpeg roda no mesmo container do app.** Para o volume de um MVP tudo bem, mas
  vídeo longo ou muitos pedidos ao mesmo tempo competem com as requisições web. O
  passo seguinte é um container separado só para render.
