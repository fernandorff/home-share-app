#!/usr/bin/env bash
# Runs the built app against a throwaway Postgres. Usage: verify.sh up|serve|seed|down (see SKILL.md)
set -euo pipefail
cd "$(dirname "$0")/../../.."
PG=homeshare-verify-pg PG_PORT=5443 PORT=8097
BASE=http://127.0.0.1:$PORT
TMP_DIR=${TMPDIR:-/tmp}/homeshare-verify
# Set here on purpose, so a DATABASE_URL from the shell can never point this at a real database.
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:$PG_PORT/homeshare_test
# Nothing else from the shell reaches the app: a failed check must not report to Sentry or serve another folder.
unset SENTRY_DSN SENTRY_ENVIRONMENT SENTRY_RELEASE VITE_SENTRY_DSN VITE_SENTRY_ENVIRONMENT VITE_SENTRY_TRACES_SAMPLE_RATE \
  WEB_DIR APP_ENV CRON_SECRET SCHEDULED_JOBS DATABASE_POOL_MAX \
  NEXT_PUBLIC_VAPID_PUBLIC_KEY VAPID_PRIVATE_KEY VAPID_SUBJECT GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET

fail() { echo "FAIL: $*" >&2; exit 1; }

# request <jar> <expected status> <method> <path> [json]: prints the body, stops on another status
request() {
  local jar=$TMP_DIR/$1.jar want=$2 method=$3 path=$4 body=${5:-} out status
  local args=(-sS -b "$jar" -c "$jar" -X "$method" -w '\n%{http_code}')
  [ -n "$body" ] && args+=(-H 'content-type: application/json' -d "$body")
  # localhost, not 127.0.0.1: curl only sends the Secure cookie over plain http to localhost
  out=$(curl "${args[@]}" "http://localhost:$PORT$path") || fail "$method $path: no answer from the server"
  status=${out##*$'\n'}
  [ "$status" = "$want" ] || fail "$method $path: expected $want, got $status: ${out%$'\n'*}"
  printf '%s' "${out%$'\n'*}"
}

case "${1:-}" in
up)
  docker run -d --rm --name $PG -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=homeshare_test \
    -p 127.0.0.1:$PG_PORT:5432 postgres:16-alpine >/dev/null
  # -h 127.0.0.1: the image's first start (init) only listens on the socket
  timeout 60 sh -c "until docker exec $PG pg_isready -h 127.0.0.1 -U postgres -q; do sleep 1; done"
  npx prisma migrate deploy
  npm run build
  cargo build --manifest-path server/Cargo.toml
  ;;
serve)
  ! curl -s -o /dev/null "$BASE" || fail "port $PORT is already in use"
  mkdir -p "$TMP_DIR"
  echo $$ > "$TMP_DIR/server.pid"
  JWT_SECRET=$(openssl rand -hex 32) PORT=$PORT exec ./server/target/debug/home-share-server
  ;;
seed)
  mkdir -p "$TMP_DIR"; rm -f "$TMP_DIR"/*.jar
  run=$(date +%s) today=$(date +%F)
  timeout 60 sh -c "until curl -sf -o /dev/null $BASE/api/health; do sleep 1; done" || fail "no server on port $PORT; is serve running?"
  request owner 201 POST /api/auth/register "{\"name\":\"Verify Owner\",\"username\":\"v-owner-$run\",\"password\":\"verify-password-123\"}" >/dev/null
  request member 201 POST /api/auth/register "{\"name\":\"Verify Member\",\"username\":\"v-member-$run\",\"password\":\"verify-password-123\"}" >/dev/null
  code=$(request owner 201 POST /api/groups '{"name":"Verify House"}' | grep -oE '"joinCode":"[^"]+"' | cut -d'"' -f4)
  request member 200 POST /api/groups/join "{\"code\":\"$code\"}" >/dev/null
  payer=$(request owner 200 GET /api/auth/me | grep -oE '"id":[0-9]+' | head -1 | cut -d: -f2)
  request owner 201 POST /api/expenses "{\"description\":\"Verify groceries\",\"amount\":100,\"date\":\"$today\",\"payerId\":$payer,\"splitEqually\":true}" >/dev/null
  request owner 201 POST /api/shopping-items '{"name":"Verify milk"}' >/dev/null
  balances=$(request owner 200 GET /api/balances)
  grep -q '"balance":50}' <<<"$balances" && grep -q '"balance":-50}' <<<"$balances" || fail "100 split by two should give 50 and -50: $balances"
  # Must be refused
  request nobody 401 GET /api/balances >/dev/null
  request owner 400 POST /api/expenses "{\"description\":\"bad\",\"amount\":-5,\"date\":\"$today\",\"payerId\":$payer,\"splitEqually\":true}" >/dev/null
  request owner 400 POST /api/expenses "{\"description\":\"bad\",\"amount\":5,\"date\":\"$today\",\"payerId\":\"$payer\",\"splitEqually\":true}" >/dev/null
  echo "OK username=v-owner-$run"
  ;;
down)
  pid=$(cat "$TMP_DIR/server.pid" 2>/dev/null || true)
  # After a crash the pid may belong to another program. Cut to 15 letters because Linux ps cuts the name there.
  if [ -n "$pid" ] && ps -p "$pid" | grep -q home-share-serv; then kill "$pid" || true; fi
  rm -rf "$TMP_DIR"
  docker rm -f $PG >/dev/null 2>&1 || true
  ;;
*) fail "usage: verify.sh up|serve|seed|down" ;;
esac
