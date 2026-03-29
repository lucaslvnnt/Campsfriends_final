#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
DATA_DIR="$ROOT/.data"
MONGO_DATA="$DATA_DIR/mongo"
MONGO_LOG="$DATA_DIR/mongod.log"
MONGO_CONTAINER="camping-friends-mongo"

log() {
  printf "[CampingFriends] %s\n" "$1"
}

need_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    printf "Missing required command: %s\n" "$1"
    exit 1
  fi
}

check_port() {
  local port="$1"
  if command -v nc >/dev/null 2>&1; then
    nc -z localhost "$port" >/dev/null 2>&1
    return $?
  fi
  if command -v lsof >/dev/null 2>&1; then
    lsof -i TCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
    return $?
  fi
  return 1
}

ensure_envs() {
  if [ ! -f "$BACKEND/.env" ]; then
    log "Creating backend .env from example"
    cp "$BACKEND/.env.example" "$BACKEND/.env"
  fi

  if [ ! -f "$FRONTEND/.env.local" ]; then
    log "Creating frontend .env.local from example"
    cp "$FRONTEND/.env.example" "$FRONTEND/.env.local"
  fi
}

get_mongo_uri() {
  if [ ! -f "$BACKEND/.env" ]; then
    echo ""
    return
  fi
  local line
  line=$(grep -E '^MONGODB_URI=' "$BACKEND/.env" | head -n 1 || true)
  if [ -z "$line" ]; then
    echo ""
    return
  fi
  echo "${line#MONGODB_URI=}" | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"
}

start_mongo_local() {
  local uri
  uri=$(get_mongo_uri)

  if [ -z "$uri" ]; then
    log "MONGODB_URI not set in backend/.env. Skipping Mongo start."
    return
  fi

  if ! echo "$uri" | grep -q "localhost:27017"; then
    log "MONGODB_URI is not local (localhost:27017). Skipping local Mongo start."
    return
  fi

  if check_port 27017; then
    log "MongoDB already running on port 27017."
    return
  fi

  mkdir -p "$MONGO_DATA"

  if command -v docker >/dev/null 2>&1; then
    if docker ps --format '{{.Names}}' | grep -q "^${MONGO_CONTAINER}$"; then
      log "MongoDB container already running."
    elif docker ps -a --format '{{.Names}}' | grep -q "^${MONGO_CONTAINER}$"; then
      log "Starting existing MongoDB container..."
      docker start "$MONGO_CONTAINER" >/dev/null
    else
      log "Starting MongoDB with Docker..."
      docker run -d --name "$MONGO_CONTAINER" -p 27017:27017 -v "$MONGO_DATA:/data/db" mongo:7 >/dev/null
    fi
  elif command -v mongod >/dev/null 2>&1; then
    log "Starting MongoDB (mongod) locally..."
    mongod --dbpath "$MONGO_DATA" --logpath "$MONGO_LOG" --fork >/dev/null
  else
    printf "MongoDB not found. Install MongoDB or Docker to continue.\n"
    exit 1
  fi

  log "Waiting for MongoDB to be ready..."
  for _ in {1..30}; do
    if check_port 27017; then
      log "MongoDB is ready."
      return
    fi
    sleep 0.5
  done

  printf "MongoDB did not start in time.\n"
  exit 1
}

install_deps() {
  log "Installing backend dependencies..."
  (cd "$BACKEND" && npm install)

  log "Installing frontend dependencies..."
  (cd "$FRONTEND" && npm install)
}

start_apps() {
  log "Starting backend..."
  (cd "$BACKEND" && npm run dev) &
  BACK_PID=$!

  log "Starting frontend..."
  (cd "$FRONTEND" && npm run dev) &
  FRONT_PID=$!

  log "Backend PID: $BACK_PID | Frontend PID: $FRONT_PID"
  log "Press Ctrl+C to stop both."

  trap 'log "Stopping..."; kill $BACK_PID $FRONT_PID 2>/dev/null || true' INT TERM EXIT

  while kill -0 $BACK_PID 2>/dev/null && kill -0 $FRONT_PID 2>/dev/null; do
    sleep 1
  done

  log "One process exited. Stopping the other..."
  kill $BACK_PID $FRONT_PID 2>/dev/null || true
  wait
}

need_cmd node
need_cmd npm

mkdir -p "$DATA_DIR"
mkdir -p "$BACKEND/uploads"

ensure_envs
start_mongo_local
install_deps
start_apps
