#!/usr/bin/env bash
#
# Sobe o Studio IA para o servidor.
#
# Existe porque o comando de deploy vinha escrito a mao, com o host e a
# chave embutidos — e a chave embutida era a `consagrado_vps`, de um VPS
# que tambem roda o agente de um CLIENTE. Host dentro do comando vira
# host dentro da cabeca de quem copia o comando.
#
# Aqui host, chave e caminho sao VARIAVEIS, e nao tem valor padrao de
# proposito: deploy que escolhe servidor sozinho e deploy que um dia
# sobe no servidor errado.
#
# Uso:
#   STUDIOIA_HOST=root@1.2.3.4 \
#   STUDIOIA_KEY=~/.ssh/studioia_vps \
#   scripts/deploy.sh
#
# Ou guarde num arquivo fora do git e carregue antes:
#   set -a; . ./deploy.env; set +a; scripts/deploy.sh

set -euo pipefail

faltando=()
[ -n "${STUDIOIA_HOST:-}" ] || faltando+=("STUDIOIA_HOST")
[ -n "${STUDIOIA_KEY:-}" ] || faltando+=("STUDIOIA_KEY")

if [ ${#faltando[@]} -gt 0 ]; then
  echo "✗ falta definir: ${faltando[*]}" >&2
  echo "" >&2
  echo "  STUDIOIA_HOST  usuario@ip do servidor do Studio IA" >&2
  echo "  STUDIOIA_KEY   caminho da chave SSH desse servidor" >&2
  echo "  STUDIOIA_PATH  pasta do projeto no servidor (padrao /docker/studioia)" >&2
  echo "" >&2
  echo "  A chave tem que ser do Studio IA. Se o nome dela mencionar" >&2
  echo "  outro projeto, provavelmente e a maquina errada." >&2
  exit 1
fi

CAMINHO="${STUDIOIA_PATH:-/docker/studioia}"

echo "→ ${STUDIOIA_HOST}:${CAMINHO}"

# `git pull && up -d --build` numa chamada so: o build precisa do codigo
# novo ja no disco, e duas conexoes SSH separadas abrem janela para
# subir imagem velha se a primeira falhar silenciosamente.
#
# --build nao e opcional. NEXT_PUBLIC_SITE_URL entra como ARG de build e
# o Next grava o valor DENTRO do bundle do browser: trocar a variavel e
# so reiniciar deixa o site chamando o host antigo.
ssh -i "${STUDIOIA_KEY}" "${STUDIOIA_HOST}" \
  "cd ${CAMINHO} && git pull && docker compose up -d --build"

echo "→ conferindo"
ssh -i "${STUDIOIA_KEY}" "${STUDIOIA_HOST}" \
  "cd ${CAMINHO} && git log --oneline -1 && docker compose ps"

if [ -n "${STUDIOIA_URL:-}" ]; then
  codigo=$(curl -s -o /dev/null -w "%{http_code}" "${STUDIOIA_URL}")
  echo "→ ${STUDIOIA_URL} respondeu ${codigo}"
  [ "${codigo}" = "200" ] || { echo "✗ esperava 200" >&2; exit 1; }
fi

echo "✓ no ar"
