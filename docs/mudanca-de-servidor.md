# Mudar o Studio IA de servidor

## Por que

O Studio IA roda hoje no mesmo VPS do **Consagrado**, que é projeto de um
cliente: mesma máquina (`srv2058920.hstgr.cloud`), mesmo Traefik, mesmo login
root, mesma chave SSH — a `consagrado_vps`.

Duas consequências, e nenhuma é teórica:

- **Mistura de responsabilidade.** Quem entra num entra no outro. O banco de um
  fica ao lado do do outro, e um deles não é seu.
- **Um núcleo só.** Medido: `nproc` = 1. Um render de 34 s leva 9–11 min ali e
  satura o único núcleo. Toda vez que um vídeo é gerado, o agente do cliente
  briga pela mesma CPU.

Separar resolve as duas de uma vez, e é também a Fase 0 do plano do motor
("subir o VPS antes de otimizar") — só que mais específica: **máquina
separada**, não máquina maior compartilhada.

## O que o código já resolve

Quase tudo. O `docker-compose.yml` é inteiramente parametrizado:

```
https://${COMPOSE_PROJECT_NAME}.${TRAEFIK_HOST}
```

O host **não aparece em nenhum arquivo `.ts`, `.tsx`, `.json` ou `Dockerfile`**
— só no `README.md`, como exemplo. Então mudar de servidor é mudar variável,
não mudar código.

## A pegadinha

`COMPOSE_PROJECT_NAME` e `TRAEFIK_HOST` **não estão no `.env.example`**, e isso
está certo enquanto o servidor é da Hostinger: o painel Docker deles injeta as
duas. **Num servidor novo fora daquele painel, ninguém injeta** — e o compose
sobe com as duas vazias, gerando uma regra de Traefik inválida e um
`NEXT_PUBLIC_SITE_URL` igual a `https://.`.

Então, no servidor novo, o `.env` precisa das 12 variáveis do `.env.example`
**mais estas duas**:

```
COMPOSE_PROJECT_NAME=studioia
TRAEFIK_HOST=<o hostname do servidor novo>
```

## `--build` não é opcional

`NEXT_PUBLIC_SITE_URL` entra como **argumento de build**: o Next grava o valor
dentro do bundle que vai para o browser. Trocar a variável e só reiniciar o
contêiner deixa o site chamando o host antigo, sem erro nenhum aparecendo.

Toda troca de host exige `docker compose up -d --build`.

## Passo a passo

### 1. Criar o servidor e a chave — seu

- VPS novo, com **mais de 1 núcleo** (o render é o gargalo).
- Chave SSH **nova**, do Studio IA. Nome que diga isso, por exemplo
  `~/.ssh/studioia_vps`. Não reaproveitar a `consagrado_vps`: reaproveitar a
  chave é manter as duas máquinas ligadas pelo que importa.
- Traefik (ou outro proxy) com Let's Encrypt, como no servidor atual.

### 2. Levar o `.env` — seu

As 12 variáveis do `.env.example` mais as duas acima. **Os valores não passam
por aqui nem pelo chat**: copie do painel do servidor atual direto para o novo.

### 3. Primeiro deploy

```bash
export STUDIOIA_HOST=root@<ip-novo>
export STUDIOIA_KEY=~/.ssh/studioia_vps
export STUDIOIA_URL=https://studioia.<hostname-novo>
scripts/deploy.sh
```

### 4. Atualizar o que vive fora do repositório

Estes três apontam para o host antigo e **não mudam sozinhos**:

| Onde | O que | Se esquecer |
| --- | --- | --- |
| Supabase → Authentication → URL Configuration | Site URL e Redirect URLs | login e recuperação de senha quebram |
| Asaas → Integrações → Webhooks | URL do webhook | pagamento confirmado não credita |

### O n8n não precisa de nada

Isto foi **verificado no export do fluxo**, não suposto: o hostname atual
aparece **zero vezes** lá dentro. O fluxo monta os endereços do nosso servidor
a partir do que o app manda:

```js
callback_url.replace('/api/webhooks/video-ready', '/api/render/motion')
callback_url.replace('/api/webhooks/video-ready', '/api/render/merge')
```

E o `callback_url` vem de `NEXT_PUBLIC_SITE_URL`. Então, quando o host muda, o
n8n acompanha sozinho — sem tocar em nó nenhum.

**O preço disso é um acoplamento invisível.** O caminho
`/api/webhooks/video-ready` virou contrato: ele é a âncora da substituição.
Renomear essa rota, ou mudar o `callback_url` para apontar para outro lugar,
faz o n8n montar uma URL de render errada — e o sintoma não é erro de rota, é
vídeo que fica "Renderizando..." para sempre com o crédito já gasto.

Se um dia essa rota precisar mudar, mude o fluxo do n8n **antes**.

### 5. Conferir de ponta a ponta

Não basta a home responder 200:

1. Home em 200
2. Login funciona (prova que o Supabase aceitou a nova origem)
3. Gerar um vídeo b-roll (1 crédito) e ver chegar — prova o caminho inteiro:
   app → n8n → callback → storage

### 6. Só então desligar o antigo

Deixar o contêiner velho de pé até o item 5 passar no novo. Desligar antes
troca um problema de arquitetura por uma queda.

## Permissões para eu conseguir subir

Os comandos de deploy que eu posso rodar estão fixados em
`.claude/settings.local.json`, com host e chave **escritos por extenso**. Com o
servidor novo eles param de valer, e eu não altero esse arquivo — ele é o que
limita o que eu posso fazer, e me deixar ampliá-lo anula o propósito dele.

Quando o servidor existir, me diga o host e eu te passo as linhas exatas para
você mesmo colar em `permissions.allow`.
