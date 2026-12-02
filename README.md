# Studio IA — SaaS de vídeos com Clone Digital + B-Rolls

MVP em Next.js 16 (App Router) + TypeScript + Tailwind v4 + Supabase, com a geração
de vídeo delegada a webhooks do n8n.

```
src/
  app/
    (app)/                  rotas privadas (header + créditos compartilhados)
      dashboard/            painel: saldo, banner do clone, grid de vídeos
      onboarding/           upload do vídeo base + áudio da voz
      criar/                formato, tema, estruturas de roteiro, gerar
    api/webhooks/           callbacks que o n8n chama de volta
    auth/confirm/           troca do link de e-mail por sessão
    login/                  login e cadastro
  components/               header, cards, badges, UI compartilhada
  lib/                      clients Supabase, env, tipos, roteiros
  proxy.ts                  renova a sessão e barra rota privada (ex-middleware)
supabase/schema.sql         tabelas, trigger, RLS, RPCs e Storage
```

## Rodando local

```bash
cp .env.example .env.local   # preencha com os dados do seu projeto
npm run dev
```

## Checklist do painel do Supabase

### 1. SQL Editor
Cole e rode `supabase/schema.sql` inteiro. Ele cria:

- tabelas `profiles` e `videos` (com constraints de `plan_tier`, `video_type`, `status`);
- a trigger `on_auth_user_created` → cria o `profiles` no cadastro (1 crédito de clone, 2 de b-roll);
- RLS em ambas as tabelas (cada usuário só vê o que é dele);
- as RPCs `create_video_job` (desconta crédito + cria o job, atômico) e `fail_video_job` (estorna);
- o bucket privado `avatars` com policies por pasta `<user_id>/`.

Confira depois em **Database → Tables** que `profiles` e `videos` aparecem com o cadeado
de RLS, e em **Storage** que o bucket `avatars` existe e está **privado**.

### 2. Authentication → Providers
- **Email** ligado, com **Confirm email** ligado (recomendado) ou desligado para testar mais rápido.
- Em **URL Configuration**: `Site URL` = a URL do app; em `Redirect URLs` adicione
  `http://localhost:3000/auth/confirm` e a mesma rota no domínio de produção.

#### Templates de e-mail — obrigatório para a recuperação de senha

Em **Authentication → Email Templates**, o template **Reset Password** vem de fábrica
com `{{ .ConfirmationURL }}`. Esse link passa pelo endpoint do Supabase e devolve a
sessão no *fragmento* da URL (`#access_token=…`), que o servidor nunca enxerga — com
`@supabase/ssr` ele não funciona. Troque o corpo por:

```html
<p>Recebemos um pedido para redefinir a sua senha.</p>
<p>
  <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">
    Definir nova senha
  </a>
</p>
<p>O link vale por uma hora. Se não foi você, ignore este e-mail.</p>
```

O mesmo vale para **Confirm signup**, com `type=signup`. O que importa é sair
`token_hash` + `type`: é isso que `/auth/confirm` troca por sessão com `verifyOtp`.

Sem essa troca, o botão "Esqueci minha senha" envia o e-mail normalmente, mas o link
cai no login com `?erro=link-invalido`.

### 3. Project Settings → API
Copie para o `.env.local`:
- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` → `SUPABASE_SERVICE_ROLE_KEY` (só no servidor, nunca com `NEXT_PUBLIC_`)

### 4. n8n
Dois webhooks de entrada e dois de saída.

> Os fluxos prontos para importar estão em [`n8n/`](n8n/) — veja
> [`n8n/README.md`](n8n/README.md) para o passo a passo da importação.

**Entrada (o app chama):**

| Variável | Quando dispara | Payload |
| --- | --- | --- |
| `N8N_WEBHOOK_ONBOARDING` | ao salvar o onboarding | `user_id`, `email`, `video_url`, `audio_url`, `company_name`, `niche` |
| `N8N_WEBHOOK_GENERATE_VIDEO` | ao clicar em Gerar Vídeo | `video_id`, `user_id`, `video_type`, `title`, `category`, `topic`, `script`, `voice_id`, `base_video_url`, `callback_url` |

**Saída (o n8n chama de volta), com o header `x-webhook-secret: <N8N_CALLBACK_SECRET>`:**

| Rota | Body | Efeito |
| --- | --- | --- |
| `POST /api/webhooks/clone-ready` | `{ user_id, voice_id, base_video_url? }` | grava o `voice_id` e tira o banner do painel |
| `POST /api/webhooks/video-ready` | `{ video_id, status: 'completed' \| 'failed', final_video_url?, error_message? }` | troca o badge para **Pronto** ou **Erro** |

As URLs do vídeo base e do áudio são **signed URLs de 1 ano** — o bucket segue privado e o
n8n consegue baixar os arquivos.

## Decisões que valem saber

- **Crédito desconta no banco, não no app.** `create_video_job` faz `UPDATE ... WHERE credits > 0`
  e só insere o vídeo se a linha foi afetada — clique duplo não gera dois vídeos com um crédito.
- **Se o n8n não responde, o crédito volta.** O Server Action chama `fail_video_job` e mostra o erro.
- **Créditos não são editáveis pelo cliente.** O `GRANT UPDATE` em `profiles` cobre só
  `company_name`, `niche`, `voice_id`, `base_video_url` e `base_audio_url`.
- **Upload vai direto do browser para o Storage**, sem passar pelo servidor do Next (que tem
  limite baixo de body em serverless).
- **`src/proxy.ts`** é o antigo `middleware.ts`, renomeado no Next 16.
- As páginas privadas declaram `export const instant = false` porque dependem de cookies de
  sessão (Cache Components do Next 16).

---

# Etapa 2 — Monetização com Asaas

Landing page pública, tela de planos e recarga, checkout Pix/cartão e webhook
que credita automaticamente.

```
src/
  app/
    page.tsx                      landing page de vendas (estática, pública)
    (app)/planos/                 assinatura mensal + pacotes avulsos
    api/checkout/                 cria cliente, cobrança ou assinatura no Asaas
    api/webhooks/asaas/           credita quando o pagamento confirma
  lib/
    billing.ts                    catálogo: preços, créditos, rótulos
    asaas.ts                      cliente da API v3 do Asaas
    document.ts                   validação de CPF/CNPJ
supabase/migrations/
  0002_billing_asaas.sql          purchases, billing_events, credited_payments
```

## Checklist — rode nesta ordem

### 1. Supabase → SQL Editor
Cole e rode `supabase/migrations/0002_billing_asaas.sql`. Ele:

- libera o tier `agency` no check de `plan_tier`;
- adiciona `asaas_customer_id`, `cpf_cnpj`, `asaas_subscription_id`,
  `subscription_status` e `plan_renews_at` em `profiles`;
- cria `purchases` (RLS: o usuário só lê as próprias; quem escreve é o servidor);
- cria `billing_events` (idempotência por evento) e `credited_payments`
  (idempotência por cobrança);
- cria as RPCs `apply_asaas_payment` e `mark_subscription_status`.

### 2. Asaas → Integrações → Chave de API
Copie a chave para `ASAAS_API_KEY` e defina `ASAAS_ENVIRONMENT`
(`sandbox` para testar, `production` para valer). **A chave de produção
devolve 401 no sandbox e vice-versa** — é o erro mais comum aqui.

### 3. Asaas → Integrações → Webhooks
- **URL:** `https://seu-dominio.com/api/webhooks/asaas`
- **Token de autenticação:** gere um e coloque o MESMO valor em
  `ASAAS_WEBHOOK_TOKEN`. Ele chega no header `asaas-access-token`.
  Regras do Asaas: 32 a 255 caracteres, sem espaços, e não pode ser uma API Key.

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- **Eventos:** marque no mínimo `PAYMENT_CONFIRMED` e `PAYMENT_RECEIVED`.
  Marcar também `PAYMENT_OVERDUE` e `PAYMENT_REFUNDED` mantém o status da
  assinatura em dia.

Em desenvolvimento o Asaas não alcança `localhost`: use um túnel
(`npx localtunnel --port 3000`, ngrok ou similar) e aponte o webhook para ele.

### 4. `SUPABASE_SERVICE_ROLE_KEY` virou obrigatória
O checkout grava em `purchases` e o webhook soma créditos — as duas coisas
que o RLS proíbe para o cliente. Sem essa variável o checkout devolve 500.

## Como testar sem gastar dinheiro

1. `ASAAS_ENVIRONMENT=sandbox` com a chave de sandbox.
2. Crie a conta no app, vá em **Planos**, escolha um item e informe um CPF válido
   (o sandbox aceita qualquer CPF com dígito verificador correto).
3. Na fatura do Asaas, pague com Pix de sandbox ou com o cartão de teste.
4. Confira em **Asaas → Logs de Webhooks** se o POST saiu com 200, e no Supabase
   se `billing_events` ganhou a linha e `profiles` ganhou os créditos.

## Por que a idempotência tem duas camadas

O Asaas entrega **at least once** e dispara `PAYMENT_CONFIRMED` **e**
`PAYMENT_RECEIVED` para a mesma cobrança. Sem proteção, o usuário receberia
crédito duas vezes por um pagamento só.

- `billing_events` tem PK no `id` do evento (`evt_...`) → mata o reenvio do
  mesmo evento.
- `credited_payments` tem PK no `id` da cobrança (`pay_...`) → garante que uma
  cobrança credita uma única vez, mesmo vindo por eventos diferentes.

Cobrança recorrente de assinatura gera um `pay_...` novo todo mês, então ela
credita de novo — que é exatamente o comportamento desejado.

## Troca de plano

Assinar um plano tendo outra assinatura ativa cancela a anterior no Asaas
(`DELETE /v3/subscriptions/{id}`) **antes** de criar a nova. A ordem importa:
se o cancelamento falhar, o checkout para ali e devolve erro, porque duas
assinaturas vivas significam duas cobranças no mês seguinte.

- 404 no cancelamento é tratado como "já não existe" e o fluxo segue.
- Cobranças de assinatura ainda `pending` viram `canceled` no histórico.
- O perfil passa a apontar para a assinatura nova já no checkout, antes do
  pagamento — é ela que a próxima troca precisa cancelar.
- Na tela de planos, quem já tem assinatura vê um aviso e um diálogo de
  confirmação antes da troca.

O usuário não perde os créditos que já estão no saldo.

## Limitações conhecidas desta etapa

- **Os créditos de uma assinatura cancelada continuam no saldo.** Cancelar para
  a cobrança do mês seguinte; não tira o que já foi entregue. Se a regra for
  "perdeu o plano, perdeu o saldo", isso vira uma linha a mais no cancelamento.
- **Os créditos não zeram na virada do mês.** Eles somam. Se a regra for
  "o saldo do plano expira", isso vira um job mensal.
- **Os preços dos pacotes avulsos foram definidos aqui**, não no seu briefing:
  R$ 79 (3 Clones), R$ 69 (10 B-Rolls) e R$ 129 (5 Clones + 10 B-Rolls).
  Estão todos em `src/lib/billing.ts` — mudar lá muda a landing, a tela de
  planos e o checkout de uma vez.

---

# Deploy no Gerenciador Docker da Hostinger

```
Dockerfile           build multi-stage, imagem final só com o servidor standalone
docker-compose.yml   serviço `web` + labels do Traefik
.dockerignore        mantém segredos e lixo fora da imagem
next.config.ts       output: "standalone"
```

## A pegadinha das variáveis `NEXT_PUBLIC_`

O Next **grava o valor das variáveis `NEXT_PUBLIC_` dentro do JavaScript que vai
para o browser, na hora do build**. Declarar só em `environment:` não basta: o
container sobe, a landing page funciona, e a tela de login quebra ao montar o
cliente do Supabase — porque no bundle o valor ficou `undefined`.

Por isso o `docker-compose.yml` passa as três nos **dois** lugares:

```yaml
build:
  args:
    NEXT_PUBLIC_SUPABASE_URL: ${NEXT_PUBLIC_SUPABASE_URL}
    NEXT_PUBLIC_SUPABASE_ANON_KEY: ${NEXT_PUBLIC_SUPABASE_ANON_KEY}
    NEXT_PUBLIC_SITE_URL: https://${COMPOSE_PROJECT_NAME}.${TRAEFIK_HOST}
```

Consequência prática: **mudar qualquer `NEXT_PUBLIC_` exige rebuild**, não basta
reiniciar o container.

## Deploy por SSH: cuidado com `TRAEFIK_HOST`

`COMPOSE_PROJECT_NAME` e `TRAEFIK_HOST` são injetados **pelo painel** da Hostinger.
Rodando `docker compose` direto por SSH, eles não existem no ambiente — e os dois
se comportam de formas diferentes:

- `COMPOSE_PROJECT_NAME` o próprio Compose preenche com o nome da pasta, então passa batido.
- `TRAEFIK_HOST` fica **vazio**, com um `WARN` no meio do log que é fácil não ver.

O estrago é duplo e silencioso:

```
traefik.http.routers.studioia.rule=Host(`studioia.`)   → 404 em tudo
NEXT_PUBLIC_SITE_URL=https://studioia.                 → callback_url quebrado
```

O primeiro você percebe na hora. O segundo não: o site volta ao ar e só os vídeos
param de fechar, porque o n8n recebe um `callback_url` inválido. E como é variável
`NEXT_PUBLIC_`, o valor errado fica **gravado na imagem** — restart não corrige,
só rebuild.

A prevenção é deixar a variável fixa no `.env` do servidor:

```bash
echo 'TRAEFIK_HOST=srv2058920.hstgr.cloud' >> /docker/SEU-PROJETO/.env
```

Sem o prefixo do projeto: o domínio final é montado como
`${COMPOSE_PROJECT_NAME}.${TRAEFIK_HOST}`.

Depois de qualquer deploy, confira:

```bash
docker exec SEU-CONTAINER printenv NEXT_PUBLIC_SITE_URL
```

## Variáveis a cadastrar no painel

`COMPOSE_PROJECT_NAME` e `TRAEFIK_HOST` a Hostinger injeta sozinha. O resto é seu:

| Variável | Observação |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | também vai para o build |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | também vai para o build |
| `SUPABASE_SERVICE_ROLE_KEY` | só runtime |
| `N8N_WEBHOOK_ONBOARDING` | Production URL do workflow 1 |
| `N8N_WEBHOOK_GENERATE_VIDEO` | Production URL do workflow 2 |
| `N8N_CALLBACK_SECRET` | mesmo valor do nó Config dos dois workflows |
| `ASAAS_API_KEY` | chave de produção |
| `ASAAS_ENVIRONMENT` | `production` (é o default do compose) |
| `ASAAS_WEBHOOK_TOKEN` | mesmo valor do webhook no painel do Asaas |

`NEXT_PUBLIC_SITE_URL` **não** é cadastrada: o compose a monta a partir de
`https://${COMPOSE_PROJECT_NAME}.${TRAEFIK_HOST}`.

## Depois do primeiro deploy

O domínio muda, e três integrações apontam para ele. Atualize as três, ou o ciclo
não fecha:

1. **Supabase → Authentication → URL Configuration**: `Site URL` para o novo
   domínio e `https://SEU-DOMINIO/auth/confirm` em *Redirect URLs*.
2. **Asaas → Integrações → Webhooks**: URL para
   `https://SEU-DOMINIO/api/webhooks/asaas`.
3. **n8n → nó Config do workflow 1**: `app_base_url` para o novo domínio.
   (O workflow 2 não precisa: o `callback_url` vem no corpo do webhook.)

## Testando a imagem localmente

```bash
docker build \
  --build-arg NEXT_PUBLIC_SUPABASE_URL="$NEXT_PUBLIC_SUPABASE_URL" \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="$NEXT_PUBLIC_SUPABASE_ANON_KEY" \
  --build-arg NEXT_PUBLIC_SITE_URL="http://localhost:3000" \
  -t studio-ia:local .

docker run --rm -p 3000:3000 --env-file .env.local studio-ia:local
```

O `HEALTHCHECK` da imagem bate em `/` a cada 30s — `docker ps` mostra
`healthy` quando o app está de pé.

## Erro `Unexpected token '<', "<!DOCTYPE "... is not valid JSON`

Aparece no quadro vermelho do formulário (login, cadastro, criar vídeo, checkout).
É enganoso: **parece um crash do Next, e quase nunca é**.

Repare onde a mensagem é renderizada. Se ela está dentro do `Alert` do formulário,
no lugar de `state.error`, então a Server Action **rodou até o fim e retornou** esse
texto. Ou seja: quem recebeu HTML em vez de JSON foi uma chamada feita pelo servidor,
não o seu navegador.

### A causa mais provável: a URL do Supabase apontando para o próprio app

Se `NEXT_PUBLIC_SUPABASE_URL` tiver o domínio do app em vez do domínio do Supabase,
o cliente chama `https://SEU-APP/auth/v1/token`, bate no próprio Next, recebe a
página HTML e reclama que não é JSON.

```bash
# no servidor
grep NEXT_PUBLIC_SUPABASE_URL /docker/SEU-PROJETO/.env
```

Tem que terminar em **`.supabase.co`**. O valor certo está em
Supabase → Project Settings → API → **Project URL**. Depois de corrigir, **rebuilde** —
variável `NEXT_PUBLIC_` é gravada no bundle no build, restart não adianta.

### Como separar as causas em dois minutos

| Teste | Resultado | Conclusão |
| --- | --- | --- |
| `curl -i -X POST https://SEU-APP/api/webhooks/asaas` | `401` | as variáveis chegaram no container |
| idem | `503` | as variáveis **não** chegaram — cadastre e rebuilde |
| `curl -i -X POST https://SEU-APP/login -H "Next-Action: 00000000000000000000000000000000000000ab"` | `X-Nextjs-Action-Not-Found` | Server Actions funcionam; o problema é dentro da action |
| `docker logs -f CONTAINER` durante a tentativa | nada aparece | a action não lançou exceção — ela **retornou** o erro |

Os dois primeiros `curl` são seguros: não expõem nenhum valor.

### Sobre o `allowedOrigins`

`next.config.ts` libera o host público nas Server Actions:

```ts
experimental: {
  serverActions: {
    allowedOrigins: siteHost ? [siteHost] : undefined,
  },
}
```

Isso é configuração correta atrás de um reverse proxy e previne um erro de CSRF de
mesmo sintoma — mas não era a causa no caso acima. `siteHost` sai de
`NEXT_PUBLIC_SITE_URL`, passado como build arg pelo `docker-compose.yml`. Como o
`next.config.ts` é avaliado no build (modo standalone), **mudar o domínio exige
rebuild**.
