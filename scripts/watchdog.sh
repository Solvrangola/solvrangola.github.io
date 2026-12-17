#!/usr/bin/env bash
# Relança o site se o processo morrer (o contentor reiniciado mata tudo, mas
# este ciclo recupera assim que voltar a correr). Uma instância só.
cd "$(dirname "$0")/.." || exit 1

if pgrep -f "scripts/watchdog.sh" | grep -qv "$$"; then
  exit 0
fi

while true; do
  if ! curl -sf -o /dev/null --max-time 5 http://localhost:12000/; then
    ./scripts/up.sh >> .watchdog.log 2>&1
  fi
  sleep 30
done
