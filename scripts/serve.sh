#!/usr/bin/env bash
# Servidor de produção local com reinício automático.
# SOLVRA_DEMO=1 gera conteúdo de demonstração quando não existe base de dados.
cd "$(dirname "$0")/.." || exit 1
export SOLVRA_DEMO=1
while true; do
  ./node_modules/.bin/next start -p 12000 >> .server.log 2>&1
  echo "[serve] servidor terminou ($(date '+%H:%M:%S')), a reiniciar em 2s" >> .server.log
  sleep 2
done
