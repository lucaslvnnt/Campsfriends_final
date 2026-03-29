#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$ROOT/backend"
npm run dev &
BACK_PID=$!

echo "Backend started (PID $BACK_PID)"

cd "$ROOT/frontend"
npm run dev &
FRONT_PID=$!

echo "Frontend started (PID $FRONT_PID)"

echo "Press Ctrl+C to stop both."

trap 'echo "Stopping..."; kill $BACK_PID $FRONT_PID 2>/dev/null || true' INT TERM EXIT

while kill -0 $BACK_PID 2>/dev/null && kill -0 $FRONT_PID 2>/dev/null; do
  sleep 1
done

echo "One process exited. Stopping the other..."
kill $BACK_PID $FRONT_PID 2>/dev/null || true
wait
