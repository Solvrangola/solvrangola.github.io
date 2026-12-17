#!/usr/bin/env bash
# Publica uma pré-visualização na Vercel sem enviar credenciais locais.
# Com VERCEL_TOKEN definido o deploy fica na conta; sem ele é anónimo (--temporary,
# expira em 1 h e tem de ser reclamado no link impresso no fim).
set -u
cd "$(dirname "$0")/.." || exit 1

restore() {
  [ -f /tmp/solvra-env.local.bak ] && mv /tmp/solvra-env.local.bak .env.local
  [ -f /tmp/solvra-config.json.bak ] && mv /tmp/solvra-config.json.bak data/config.json
  [ -f /tmp/solvra-db.json.bak ] && mv /tmp/solvra-db.json.bak data/db.json
  return 0
}
trap restore EXIT

# As credenciais e a base local nunca vão no pacote; o build corre em modo demonstração.
[ -f .env.local ] && mv .env.local /tmp/solvra-env.local.bak
[ -f data/config.json ] && mv data/config.json /tmp/solvra-config.json.bak
[ -f data/db.json ] && mv data/db.json /tmp/solvra-db.json.bak

rm -rf .next .vercel

if [ -n "${VERCEL_TOKEN:-}" ]; then
  npx --yes vercel@latest deploy --prod --yes --token "$VERCEL_TOKEN"
else
  SOLVRA_DEMO=1 npx --yes vercel@latest deploy --temporary --yes
fi

# Repõe o build local para o servidor da sandbox.
npm run build >/dev/null 2>&1 || true
