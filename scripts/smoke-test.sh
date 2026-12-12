#!/usr/bin/env bash
#
# Starts the frontend container, the server container and a database, and checks
# from the outside, through the frontend's port only, that they work together.
#
#   scripts/smoke-test.sh              build both images, then test them
#   scripts/smoke-test.sh --no-build   test images that exist already (as CI does);
#                                      BOARDCRAFT_SERVER_IMAGE and
#                                      BOARDCRAFT_FRONTEND_IMAGE name them
#   scripts/smoke-test.sh --browser    also run the browser tests of frontend/e2e-real
#                                      against the containers (needs the frontend's
#                                      npm packages and Playwright's Chromium)
#
# The test runs as a Compose project of its own (`boardcraft-smoke`) and removes
# it afterwards, so it does not touch a development database. SMOKE_PORT sets the
# local port of the frontend (default 18080).

set -euo pipefail
cd "$(dirname "$0")/.."

build=(--build)
browser=false
for argument in "$@"; do
  case "$argument" in
    --no-build) build=(--no-build) ;;
    --browser) browser=true ;;
    *)
      echo "Unknown option: $argument" >&2
      exit 2
      ;;
  esac
done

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
body_has() { grep -q -- "$1" "$work/body"; }

# A browser's view of the API: cookies are kept in a jar, and the CSRF token from
# its cookie is repeated in a header unless the fourth argument is "no-token".
#   send <method> <path> [<JSON body>] [no-token]   prints the status
jar="$work/cookies"
csrf_token() { awk '$6 == "XSRF-TOKEN" {print $7}' "$jar" 2>/dev/null || true; }
send() {
  local arguments=(--silent --noproxy '*' --max-time 15 --output "$work/body" --dump-header "$work/headers"
    --cookie "$jar" --cookie-jar "$jar" --request "$1" --header 'Accept: application/json')
  if [[ -n "${3:-}" ]]; then arguments+=(--header 'Content-Type: application/json' --data "$3"); fi
  if [[ "${4:-}" != "no-token" ]]; then arguments+=(--header "X-XSRF-TOKEN: $(csrf_token)"); fi
  curl "${arguments[@]}" "${base}$2" || true
  awk 'NR==1 {print $2}' "$work/headers"
}
# A browser opening a live connection: the handshake of a WebSocket with the
# cookies of the jar. What the server sends in the first seconds is kept.
#   upgrade <path> [<origin>]   prints the status
upgrade() {
  curl --silent --noproxy '*' --http1.1 --max-time 3 --output "$work/body" --dump-header "$work/headers" \
    --cookie "$jar" --header 'Connection: Upgrade' --header 'Upgrade: websocket' \
    --header 'Sec-WebSocket-Version: 13' --header "Sec-WebSocket-Key: $(head -c 16 /dev/urandom | base64)" \
    --header "Origin: ${2:-$base}" "${base}$1" || true
  awk 'NR==1 {print $2}' "$work/headers"
}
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

check "/version.json answers 200" "$(status /version.json)" "200"
check "/version.json must be revalidated" "$(header Cache-Control)" "no-cache"
if body_has '"version":"' && body_has '"commit":"'; then
  pass "/version.json reports the version and the commit of the web app"
else
  fail "/version.json reports the version and the commit of the web app (got '$(head -c 200 "$work/body")')"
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

echo "Accounts through the frontend"
account='{"email":"smoke@example.com","name":"Smoke Test","password":"correct horse battery"}'
check "/api/session answers 200 without a session" "$(send GET /api/session)" "200"
if body_has '"account":null'; then pass "nobody is signed in"; else fail "nobody is signed in"; fi
if [[ -n "$(csrf_token)" ]]; then pass "the CSRF token arrives as a cookie"; else fail "the CSRF token arrives as a cookie"; fi
check "a protected endpoint answers 401 without a session" "$(send GET /api/account/passkeys)" "401"
check "registering without the CSRF header is refused" "$(send POST /api/auth/register "$account" no-token)" "403"
check "registering answers 201" "$(send POST /api/auth/register "$account")" "201"
if body_has '"admin":true'; then pass "the first account is an administrator"; else fail "the first account is an administrator"; fi
session_cookie="$(header Set-Cookie | grep '^BOARDCRAFT_SESSION=' || true)"
if [[ "$session_cookie" == *HttpOnly* && "$session_cookie" == *SameSite=Lax* ]]; then
  pass "the session cookie is HttpOnly and SameSite=Lax"
else
  fail "the session cookie is HttpOnly and SameSite=Lax (got '$session_cookie')"
fi
check "/api/session answers 200 with the session" "$(send GET /api/session)" "200"
if body_has '"email":"smoke@example.com"'; then pass "registering signed in"; else fail "registering signed in"; fi
check "a protected endpoint answers 200 with the session" "$(send GET /api/account/passkeys)" "200"
check "a change without the CSRF header is refused" "$(send PATCH /api/account '{"name":"Forged"}' no-token)" "403"
check "a change with the CSRF header answers 200" "$(send PATCH /api/account '{"name":"Smoke Tester"}')" "200"
check "the administration answers 200 for the administrator" "$(send GET /api/admin/accounts)" "200"

echo "Boards through the frontend"
check "creating a board answers 201" "$(send POST /api/boards '{"name":"Smoke board"}')" "201"
board="$(grep -o '"id":"[^"]*"' "$work/body" | head -1 | cut -d'"' -f4)"
check "the overview answers 200" "$(send GET /api/boards)" "200"
if body_has '"name":"Smoke board"'; then pass "the overview lists the board"; else fail "the overview lists the board"; fi
check "the board answers 200 for its owner" "$(send GET "/api/boards/$board")" "200"
check "creating an invite link answers 200" "$(send POST "/api/boards/$board/invite-links" '{"role":"viewer"}')" "200"
token="$(grep -o '/join/[^"]*' "$work/body" | head -1 | cut -d/ -f3)"
# A second browser with an account of its own.
owner_jar="$jar"
jar="$work/cookies-guest"
send GET /api/session >/dev/null
guest='{"email":"guest@example.com","name":"Smoke Guest","password":"correct horse battery"}'
check "a second account registers" "$(send POST /api/auth/register "$guest")" "201"
check "the board answers 404 for an account without access" "$(send GET "/api/boards/$board")" "404"
send GET /api/boards >/dev/null
if body_has 'Smoke board'; then fail "the overview of the second account is empty"; else pass "the overview of the second account is empty"; fi
check "the invite link shows what it invites to" "$(send GET "/api/invitations/$token")" "200"
check "joining through the invite link answers 200" "$(send POST "/api/invitations/$token/accept")" "200"
check "the board answers 200 for the new viewer" "$(send GET "/api/boards/$board")" "200"
check "a viewer may not rename the board" "$(send PATCH "/api/boards/$board" '{"name":"Taken over"}')" "403"

echo "Live connection of a board through the frontend"
check "it opens for the viewer" "$(upgrade "/ws/boards/$board")" "101"
if body_has '"type":"init"' && body_has '"role":"viewer"'; then
  pass "the server greets the viewer with the board"
else
  fail "the server greets the viewer with the board (got '$(head -c 200 "$work/body" | tr -d '\0')')"
fi
jar="$owner_jar"
check "it opens for the owner" "$(upgrade "/ws/boards/$board")" "101"
if body_has '"role":"owner"'; then pass "the server greets the owner"; else fail "the server greets the owner"; fi
check "it is refused from another site" "$(upgrade "/ws/boards/$board" https://elsewhere.example)" "403"
check "it is refused for a board that does not exist" "$(upgrade /ws/boards/00000000-0000-4000-8000-000000000000)" "404"
jar="$work/no-cookies"
check "it is refused without a session" "$(upgrade "/ws/boards/$board")" "401"
jar="$owner_jar"

echo "Administration of accounts through the frontend"
# A third browser with an account that owns a board.
jar="$work/cookies-leaver"
send GET /api/session >/dev/null
leaver='{"email":"leaver@example.com","name":"Smoke Leaver","password":"correct horse battery"}'
check "a third account registers" "$(send POST /api/auth/register "$leaver")" "201"
# Signing in dropped the CSRF token; the next answer brings a new one.
send GET /api/session >/dev/null
check "it creates a board" "$(send POST /api/boards '{"name":"Left behind"}')" "201"
leaver_jar="$jar"
jar="$owner_jar"
send GET /api/admin/accounts >/dev/null
leaver_id="$(grep -o '"id":"[^"]*","email":"leaver@example.com"' "$work/body" | cut -d'"' -f4)"
check "disabling the account answers 200" "$(send PUT "/api/admin/accounts/$leaver_id/disabled" '{"disabled":true}')" "200"
jar="$leaver_jar"
check "its session no longer counts" "$(send GET /api/boards)" "401"
send GET /api/session >/dev/null
check "signing in to it is refused" "$(send POST /api/auth/sign-in '{"email":"leaver@example.com","password":"correct horse battery"}')" "403"
if body_has '"code":"account_disabled"'; then pass "the reason is that the account is disabled"; else fail "the reason is that the account is disabled"; fi
jar="$owner_jar"
check "enabling the account answers 200" "$(send PUT "/api/admin/accounts/$leaver_id/disabled" '{"disabled":false}')" "200"
jar="$leaver_jar"
check "signing in works again" "$(send POST /api/auth/sign-in '{"email":"leaver@example.com","password":"correct horse battery"}')" "200"
jar="$owner_jar"
check "deleting it without a choice for its board is refused" "$(send DELETE "/api/admin/accounts/$leaver_id")" "409"
check "deleting it and taking the board over answers 204" "$(send DELETE "/api/admin/accounts/$leaver_id?boards=transfer")" "204"
send GET /api/boards >/dev/null
if body_has '"name":"Left behind"'; then pass "the administrator has the board"; else fail "the administrator has the board"; fi
jar="$leaver_jar"
send GET /api/session >/dev/null
check "nobody signs in to the deleted account" "$(send POST /api/auth/sign-in '{"email":"leaver@example.com","password":"correct horse battery"}')" "401"
jar="$owner_jar"
send GET /api/session >/dev/null
check "the administrator cannot disable the own account" "$(send PUT "/api/admin/accounts/$(grep -o '"id":"[^"]*"' "$work/body" | head -1 | cut -d'"' -f4)/disabled" '{"disabled":true}')" "409"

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

echo "Session after the restart of the server"
check "/api/session answers 200" "$(send GET /api/session)" "200"
if body_has '"name":"Smoke Tester"'; then pass "the session survived the restart"; else fail "the session survived the restart"; fi
check "signing out answers 204" "$(send POST /api/auth/sign-out)" "204"
check "a protected endpoint answers 401 after signing out" "$(send GET /api/account/passkeys)" "401"
send GET /api/session >/dev/null
check "a wrong password is refused" "$(send POST /api/auth/sign-in '{"email":"smoke@example.com","password":"not the password"}')" "401"
check "signing in with the password answers 200" "$(send POST /api/auth/sign-in '{"email":"smoke@example.com","password":"correct horse battery"}')" "200"
send GET /api/session >/dev/null
if body_has '"email":"smoke@example.com"'; then pass "signing in started a session"; else fail "signing in started a session"; fi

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

if [[ "$browser" == true ]]; then
  echo "Browser tests against the containers"
  # The same address as BOARDCRAFT_BASE_URL of the server, which accepts live connections from it only.
  if (cd frontend && BOARDCRAFT_REAL_URL="$base" npx playwright test --config playwright.real.config.ts); then
    pass "the browser tests passed"
  else
    fail "the browser tests passed"
  fi
fi

echo
if ((failures > 0)); then
  echo "$failures check(s) failed"
  exit 1
fi
echo "All checks passed"
