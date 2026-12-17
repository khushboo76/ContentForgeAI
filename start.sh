#!/usr/bin/env sh
set -eu

ROOT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
BACKEND_PORT="${BACKEND_PORT:-8000}"
FRONTEND_PORT="${FRONTEND_PORT:-3000}"
BACKEND_PID=""

stop_backend() {
  if [ -n "$BACKEND_PID" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
    wait "$BACKEND_PID" 2>/dev/null || true
  fi
}

free_backend_port() {
  if command -v fuser >/dev/null 2>&1; then
    fuser -k -TERM "$BACKEND_PORT/tcp" >/dev/null 2>&1 || true
  elif command -v lsof >/dev/null 2>&1; then
    lsof -tiTCP:"$BACKEND_PORT" -sTCP:LISTEN | xargs -r kill 2>/dev/null || true
  fi
}

trap stop_backend EXIT INT TERM

if [ ! -x "$ROOT_DIR/backend/.venv/bin/python" ]; then
  echo "Missing backend environment. Run: cd backend && python3 -m venv .venv && .venv/bin/python -m pip install -r requirements.txt" >&2
  exit 1
fi

if [ ! -d "$ROOT_DIR/frontend/node_modules" ]; then
  echo "Missing frontend dependencies. Run: cd frontend && npm install" >&2
  exit 1
fi

free_backend_port

cd "$ROOT_DIR/backend"
FRONTEND_URL="http://localhost:$FRONTEND_PORT" \
  .venv/bin/python -m uvicorn main:app --port "$BACKEND_PORT" &
BACKEND_PID=$!
sleep 1

if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
  echo "Backend failed to start on port $BACKEND_PORT." >&2
  exit 1
fi

cd "$ROOT_DIR/frontend"
NEXT_PUBLIC_API_BASE="http://localhost:$BACKEND_PORT" \
  npm run dev -- -p "$FRONTEND_PORT"
