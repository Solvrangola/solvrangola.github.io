#!/usr/bin/env bash
# Garante o site em http://localhost:12000 (idempotente).
# Corre o servidor dentro de uma sessão tmux para sobreviver ao fim do comando.
cd "$(dirname "$0")/.." || exit 1

if curl -sf -o /dev/null --max-time 3 http://localhost:12000/; then
  echo "no ar: http://localhost:12000"
  exit 0
fi

if tmux -L solvra has-session -t site 2>/dev/null; then
  tmux -L solvra kill-session -t site
fi
tmux -L solvra new-session -d -s site './scripts/serve.sh'

for _ in $(seq 1 30); do
  if curl -sf -o /dev/null --max-time 2 http://localhost:12000/; then
    echo "no ar: http://localhost:12000"
    exit 0
  fi
  sleep 1
done

echo "não arrancou; ver .server.log" >&2
exit 1
