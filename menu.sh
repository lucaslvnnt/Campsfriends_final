#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
DATA_DIR="$ROOT/.data"
LOG_DIR="$DATA_DIR/logs"
PID_DIR="$DATA_DIR/pids"
BACK_PID_FILE="$PID_DIR/backend.pid"
FRONT_PID_FILE="$PID_DIR/frontend.pid"
MONGO_PID_FILE="$PID_DIR/mongod.pid"
MONGO_MODE_FILE="$PID_DIR/mongo.mode"
MONGO_CONTAINER="camping-friends-mongo"
MONGO_DATA="$DATA_DIR/mongo"
MONGO_LOG="$LOG_DIR/mongod.log"

log() {
  printf "[CampingFriends] %s\n" "$1"
}

open_browser() {
  local url="http://localhost:3000"
  if command -v open >/dev/null 2>&1; then
    open "$url" >/dev/null 2>&1 || true
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$url" >/dev/null 2>&1 || true
  fi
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

ensure_dirs() {
  mkdir -p "$DATA_DIR" "$LOG_DIR" "$PID_DIR" "$BACKEND/uploads" "$MONGO_DATA"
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

is_pid_running() {
  local pidfile="$1"
  if [ ! -f "$pidfile" ]; then
    return 1
  fi
  local pid
  pid=$(cat "$pidfile")
  if [ -z "$pid" ]; then
    return 1
  fi
  kill -0 "$pid" >/dev/null 2>&1
}

install_deps() {
  log "Installing backend dependencies..."
  (cd "$BACKEND" && npm install)

  log "Installing frontend dependencies..."
  (cd "$FRONTEND" && npm install)
}

start_mongo() {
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
    echo "docker" > "$MONGO_MODE_FILE"
  elif command -v mongod >/dev/null 2>&1; then
    log "Starting MongoDB (mongod) locally..."
    mongod --dbpath "$MONGO_DATA" --logpath "$MONGO_LOG" --fork --pidfilepath "$MONGO_PID_FILE" >/dev/null
    echo "local" > "$MONGO_MODE_FILE"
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

start_backend() {
  if is_pid_running "$BACK_PID_FILE"; then
    log "Backend already running."
    return
  fi
  log "Starting backend..."
  (cd "$BACKEND" && npm run dev) > "$LOG_DIR/backend.log" 2>&1 &
  echo $! > "$BACK_PID_FILE"
}

start_frontend() {
  if is_pid_running "$FRONT_PID_FILE"; then
    log "Frontend already running."
    return
  fi
  log "Starting frontend..."
  (cd "$FRONTEND" && npm run dev) > "$LOG_DIR/frontend.log" 2>&1 &
  echo $! > "$FRONT_PID_FILE"
}

stop_backend() {
  if is_pid_running "$BACK_PID_FILE"; then
    local pid
    pid=$(cat "$BACK_PID_FILE")
    log "Stopping backend (PID $pid)..."
    kill "$pid" 2>/dev/null || true
    rm -f "$BACK_PID_FILE"
  fi
}

stop_frontend() {
  if is_pid_running "$FRONT_PID_FILE"; then
    local pid
    pid=$(cat "$FRONT_PID_FILE")
    log "Stopping frontend (PID $pid)..."
    kill "$pid" 2>/dev/null || true
    rm -f "$FRONT_PID_FILE"
  fi
}

stop_mongo() {
  if [ -f "$MONGO_MODE_FILE" ]; then
    local mode
    mode=$(cat "$MONGO_MODE_FILE")
    if [ "$mode" = "docker" ]; then
      if command -v docker >/dev/null 2>&1; then
        if docker ps --format '{{.Names}}' | grep -q "^${MONGO_CONTAINER}$"; then
          log "Stopping MongoDB container..."
          docker stop "$MONGO_CONTAINER" >/dev/null
        fi
      fi
    elif [ "$mode" = "local" ]; then
      if [ -f "$MONGO_PID_FILE" ]; then
        local pid
        pid=$(cat "$MONGO_PID_FILE")
        log "Stopping MongoDB (PID $pid)..."
        kill "$pid" 2>/dev/null || true
        rm -f "$MONGO_PID_FILE"
      fi
    fi
    rm -f "$MONGO_MODE_FILE"
  fi
}

start_all() {
  ensure_dirs
  ensure_envs
  install_deps
  start_mongo
  start_backend
  start_frontend
  log "All services launched."
  log "Frontend should be on http://localhost:3000"
  sleep 2
  open_browser
}

stop_all() {
  stop_backend
  stop_frontend
  stop_mongo
  log "All services stopped."
}

status_all() {
  printf "\nStatus:\n"
  if is_pid_running "$BACK_PID_FILE"; then
    printf "- Backend: RUNNING (PID %s)\n" "$(cat "$BACK_PID_FILE")"
  else
    printf "- Backend: STOPPED\n"
  fi

  if is_pid_running "$FRONT_PID_FILE"; then
    printf "- Frontend: RUNNING (PID %s)\n" "$(cat "$FRONT_PID_FILE")"
  else
    printf "- Frontend: STOPPED\n"
  fi

  if check_port 27017; then
    printf "- MongoDB: RUNNING (port 27017)\n"
  else
    printf "- MongoDB: STOPPED\n"
  fi
  printf "\n"
}

show_logs() {
  printf "\n--- Backend log (tail) ---\n"
  if [ -f "$LOG_DIR/backend.log" ]; then
    tail -n 60 "$LOG_DIR/backend.log" || true
  else
    printf "(no backend log yet)\n"
  fi

  printf "\n--- Frontend log (tail) ---\n"
  if [ -f "$LOG_DIR/frontend.log" ]; then
    tail -n 60 "$LOG_DIR/frontend.log" || true
  else
    printf "(no frontend log yet)\n"
  fi

  printf "\n--- Mongo log (tail) ---\n"
  if [ -f "$MONGO_LOG" ]; then
    tail -n 60 "$MONGO_LOG" || true
  else
    printf "(no mongo log yet)\n"
  fi
  printf "\n"
}

clean_data() {
  stop_all
  log "Cleaning local data/logs..."
  rm -rf "$DATA_DIR"
  mkdir -p "$DATA_DIR" "$LOG_DIR" "$PID_DIR" "$MONGO_DATA"
}

menu() {
  while true; do
    printf "\n===== Camping Friends Menu =====\n"
    printf "1) Start everything\n"
    printf "2) Stop everything\n"
    printf "3) Status\n"
    printf "4) Show logs\n"
    printf "5) Clean local data (logs + mongo data)\n"
    printf "6) Exit\n"
    printf "Choose an option: "
    read -r choice

    case "$choice" in
      1) start_all ;;
      2) stop_all ;;
      3) status_all ;;
      4) show_logs ;;
      5) clean_data ;;
      6) exit 0 ;;
      *) printf "Invalid choice.\n" ;;
    esac
  done
}

need_cmd node
need_cmd npm

ensure_dirs
menu
