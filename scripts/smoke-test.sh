#!/usr/bin/env bash
#
# Starts the frontend container, the server container and a database, and checks
# from the outside, through the frontend's port only, that they work together.
#
#   scripts/smoke-test.sh              build both images, then test them
#   scripts/smoke-test.sh --no-build   test images that exist already (as CI does);
#                                      BOARDCRAFT_SERVER_IMAGE and
#                                      BOARDCRAFT_FRONTEND_IMAGE name them
#
# The test runs as a Compose project of its own (`boardcraft-smoke`) and removes
# it afterwards, so it does not touch a development database. SMOKE_PORT sets the
# local port of the frontend (default 18080).

set -euo pipefail
cd "$(dirname "$0")/.."

build=(--build)
if [[ "${1:-}" == "--no-build" ]]; then
  build=(--no-build)
fi

port="${SMOKE_PORT:-18080}"
base="http://127.0.0.1:${port}"
frontend_image="${BOARDCRAFT_FRONTEND_IMAGE:-boardcraft-frontend:local}"
compose=(docker compose -p boardcraft-smoke -f compose.yaml -f scripts/smoke-test.compose.yaml --profile app)
work="$(mktemp -d)"
failures=0

cleanup() {
  if ((failures > 0)); then
    echo
    echo "--- container logs ---"
    "${compose[@]}" logs --no-color --tail 40 || true
  fi
  "${compose[@]}" down --volumes --remove-orphans >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

pass() { echo "  ok    $1"; }
fail() {
  echo "  FAIL  $1"
  failures=$((failures + 1))
}
# check <description> <actual> <expected, as an extended regular expression>
check() {
  if [[ "$2" =~ ^($3)$ ]]; then pass "$1"; else fail "$1 (expected $3, got '${2}')"; fi
}

# Requests never go through a proxy that the environment may configure.
fetch() { curl --silent --noproxy '*' --max-time 15 --output "$work/body" --dump-header "$work/headers" "${base}$1" || true; }
status() { fetch "$1" && awk 'NR==1 {print $2}' "$work/headers"; }
header() { awk -v name="$1" 'tolower($1) == tolower(name) ":" {sub(/^[^:]*: */, ""); sub(/\r$/, ""); print}' "$work/headers"; }
is_entry_page() { grep -q '<div id="root"' "$work/body"; }
health() { docker inspect --format '{{.State.Health.Status}}' "$("${compose[@]}" ps --quiet --all "$1")"; }

echo "Starting database, server and frontend"
"${compose[@]}" up --detach --wait "${build[@]}"

echo "Containers"
check "server container is healthy" "$(health server)" "healthy"
check "frontend container is healthy" "$(health frontend)" "healthy"
check "server does not run as root" "$("${compose[@]}" exec -T server id -u)" "[1-9][0-9]*"
check "frontend does not run as root" "$("${compose[@]}" exec -T frontend id -u)" "[1-9][0-9]*"

echo "Web app"
for path in / /settings /b/some-board/settings; do
  check "$path answers 200" "$(status "$path")" "200"
  if is_entry_page; then pass "$path is the entry page"; else fail "$path is the entry page"; fi
  check "$path must be revalidated" "$(header Cache-Control)" "no-cache"
done

fetch /
asset="$(grep -o '/assets/[^"]*\.js' "$work/body" | head -1)"
if [[ -z "$asset" ]]; then
  fail "the entry page refers to a script under /assets/"
else
  check "$asset answers 200" "$(status "$asset")" "200"
  cache="$(header Cache-Control)"
  if [[ "$cache" == *public* && "$cache" == *max-age=31536000* && "$cache" == *immutable* ]]; then
    pass "$asset may be cached for a year as immutable"
  else
    fail "$asset may be cached for a year as immutable (got '$cache')"
  fi
fi

for path in /assets/missing.js /missing.png; do
  check "$path answers 404" "$(status "$path")" "404"
  if is_entry_page; then fail "$path is not the entry page"; else pass "$path is not the entry page"; fi
done

echo "API through the frontend"
check "/api/info answers 200" "$(status /api/info)" "200"
if grep -q '"name":"Boardcraft"' "$work/body"; then
  pass "/api/info is answered by the server"
else
  fail "/api/info is answered by the server (got '$(head -c 200 "$work/body")')"
fi
for path in /api/does-not-exist /api; do
  check "$path answers 401 without a session" "$(status "$path")" "401"
  if is_entry_page; then fail "$path is not the entry page"; else pass "$path is not the entry page"; fi
done

echo "Health"
check "/healthz answers 200" "$(status /healthz)" "200"
check "/actuator/health is not exposed" "$(status /actuator/health)" "404"
if is_entry_page; then fail "/actuator/health is not the entry page"; else pass "/actuator/health is not the entry page"; fi

echo "With the server stopped"
"${compose[@]}" stop server >/dev/null 2>&1
check "/ still answers 200" "$(status /)" "200"
check "/healthz still answers 200" "$(status /healthz)" "200"
check "/api/info answers with a gateway error" "$(status /api/info)" "502|504"
if is_entry_page; then fail "the gateway error is not the entry page"; else pass "the gateway error is not the entry page"; fi
check "frontend container stays healthy" "$(health frontend)" "healthy"

echo "With the server started again"
"${compose[@]}" up --detach --wait --no-build server >/dev/null 2>&1
code=""
for _ in $(seq 1 30); do
  code="$(status /api/info)"
  [[ "$code" == "200" ]] && break
  sleep 1
done
check "/api/info answers 200 again without restarting the frontend" "$code" "200"

echo "Without a server address"
set +e
output="$(docker run --rm "$frontend_image" 2>&1)"
code=$?
set -e
if ((code != 0)); then pass "the frontend container exits with an error"; else fail "the frontend container exits with an error"; fi
if [[ "$output" == *BOARDCRAFT_SERVER_URL* ]]; then
  pass "the error names BOARDCRAFT_SERVER_URL"
else
  fail "the error names BOARDCRAFT_SERVER_URL"
fi

echo
if ((failures > 0)); then
  echo "$failures check(s) failed"
  exit 1
fi
echo "All checks passed"
