# syntax=docker/dockerfile:1

# =============================================================================
#  Studio IA — imagem de produção (Next.js 16, output standalone)
#
#  IMPORTANTE: as variáveis NEXT_PUBLIC_* precisam existir no BUILD, não só na
#  execução. O Next grava o valor delas dentro do JavaScript que vai para o
#  browser. Se faltarem aqui, o app sobe, mas a tela de login quebra ao montar
#  o cliente do Supabase. Por isso elas são ARG, e o docker-compose.yml passa
#  as mesmas variáveis nos dois lugares (build.args e environment).
# =============================================================================

ARG NODE_IMAGE=node:22-alpine

# -----------------------------------------------------------------------------
#  1. Dependências — camada separada para o cache sobreviver a mudanças de código
# -----------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# -----------------------------------------------------------------------------
#  2. Build
# -----------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS builder
WORKDIR /app

ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_SITE_URL

ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL} \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# -----------------------------------------------------------------------------
#  3. Runtime — só o servidor standalone, sem node_modules e sem código-fonte
# -----------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Renderização do formato motion.
#
# O Chrome do sistema, e não o que o HyperFrames baixaria: o binário oficial
# dele é compilado contra glibc e não roda no Alpine, que é musl.
# HYPERFRAMES_CHROME_SANDBOX só cala o aviso — dentro de container o próprio
# CLI já desliga o sandbox.
ENV HYPERFRAMES_BROWSER_PATH=/usr/bin/chromium-browser
ENV HYPERFRAMES_CHROME_SANDBOX=0
ENV MOTION_GSAP_PATH=/app/vendor/gsap.min.js

# ffmpeg: /api/render/merge junta o clipe de b-roll com a narração. Faz aqui
# de graça o que o fal-ai/ffmpeg-api cobraria por chamada.
#
# chromium e fontes: /api/render/motion renderiza a animação capturando um
# navegador quadro a quadro. É de longe o que mais pesa nesta imagem, e é o
# preço de não pagar por render.
RUN apk add --no-cache ffmpeg chromium font-noto ttf-dejavu

# O CLI do HyperFrames com a versão presa: render igual daqui a seis meses.
RUN npm install -g hyperframes@0.10.10

# O gsap que a composição carrega. O standalone não o traz sozinho porque
# nenhuma linha de TypeScript o importa — ele é lido como arquivo na hora do
# render.
COPY --from=deps /app/node_modules/gsap/dist/gsap.min.js /app/vendor/gsap.min.js

# Não roda como root.
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

# O standalone já traz o server.js e só as dependências que o runtime usa.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs

EXPOSE 3000

# A landing page é estática: serve bem como alvo de health check.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/ || exit 1

CMD ["node", "server.js"]
