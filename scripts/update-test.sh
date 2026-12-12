#!/bin/sh
#
# Tests deploy/install.sh and deploy/update.sh without a server: the files they
# download come from a local folder (BOARDCRAFT_SOURCE=file://...), and a stub
# `docker` on PATH records what would be run. Questions are answered through a
# pseudo terminal made by `script` (util-linux), as a person would type them.
#
#   scripts/update-test.sh

set -eu

repository="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failures=0

fail() {
  echo "  FAIL: $1"
  failures=$((failures + 1))
}

# expect_line <file> <line>: the file has exactly this line.
expect_line() {
  grep -qxF -- "$2" "$1" || fail "$1 lacks the line: $2"
}

# expect_no_line <file> <pattern>: no line of the file matches.
expect_no_line() {
  if grep -q -- "$2" "$1"; then fail "$1 has a line matching: $2"; fi
}

# in_terminal <answers file> <command>: runs the command in a pseudo terminal,
# typing the answers one by one, and prints what the terminal showed. The pause
# keeps an answer from arriving before its question, as it would when typed.
# A command that asks more than the answers cover would wait for ever; after
# a minute it is stopped and the run counts as failed.
in_terminal() {
  while IFS= read -r answer; do
    sleep 0.4
    printf '%s\n' "$answer"
  done <"$1" | {
    status=0
    timeout 60 script -qec "$2" /dev/null || status=$?
    if [ "$status" = 124 ]; then
      echo "  FAIL: stopped after a minute, still waiting for an answer: $2" >&2
      echo "$2" >>"$work/timeouts"
    fi
    sleep 0.2
  } | tr -d '\r'
}

# answering <answers file> <command>: runs the command with the answers on a pipe.
answering() {
  cat "$1" | sh -c "$2"
}

# --- The source the scripts download from ------------------------------------
#
# The template of the test has a setting more than the real one, and makes an
# optional setting required, so that every kind of difference occurs.

source="$work/source"
mkdir -p "$source"
cp "$repository/deploy/compose.yaml" "$repository/deploy/update.sh" \
  "$repository/deploy/backup.sh" "$repository/deploy/restore.sh" "$source/"
sed 's/^#BOARDCRAFT_OIDC_NAME=/BOARDCRAFT_OIDC_NAME=/' "$repository/deploy/.env.example" >"$source/.env.example"
printf '\n# A setting only the test knows.\nBOARDCRAFT_TEST_REQUIRED=default-value\n' >>"$source/.env.example"

export BOARDCRAFT_SOURCE="file://$source"
export BOARDCRAFT_TAGS="file://$work/no-tags"

bin="$work/bin"
mkdir -p "$bin"
cat >"$bin/docker" <<'STUB'
#!/bin/sh
echo "docker $*" >>"$DOCKER_LOG"
if [ "$1 $2" = "compose pull" ] && [ -n "${DOCKER_PULL_FAILS:-}" ]; then exit 1; fi
exit 0
STUB
chmod +x "$bin/docker"
export PATH="$bin:$PATH"
export DOCKER_LOG="$work/docker.log"

# installation <folder>: an installation made with an older template: without the
# mail server, with the OIDC name commented out and with a setting no longer used.
installation() {
  mkdir -p "$1/data"
  cp "$repository/deploy/compose.yaml" "$1/"
  sed -e '/^# Optional: a mail server/,$d' \
    -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD='database password'/" \
    -e 's/^BOARDCRAFT_VERSION=.*/BOARDCRAFT_VERSION=1.0.0/' \
    "$repository/deploy/.env.example" >"$1/.env"
  printf '\n# Gone by now.\nBOARDCRAFT_OLD_SETTING=1\n' >>"$1/.env"
  chmod 600 "$1/.env"
}

# --- update.sh ----------------------------------------------------------------

echo "update.sh without a terminal names the differences and changes nothing"
folder="$work/unattended"
installation "$folder"
cp "$folder/.env" "$work/env.before"
: >"$DOCKER_LOG"
(cd "$folder" && sh "$source/update.sh" </dev/null >"$work/out" 2>&1) || fail "update.sh failed: $(cat "$work/out")"
cmp -s "$folder/.env" "$work/env.before" || fail ".env was changed"
[ ! -f "$folder/.env.previous" ] || fail ".env.previous was made"
expect_line "$work/out" "  BOARDCRAFT_SMTP_HOST: new"
expect_line "$work/out" "  BOARDCRAFT_TEST_REQUIRED: new"
expect_line "$work/out" "  BOARDCRAFT_OIDC_NAME: commented out, but required now"
expect_line "$work/out" "  BOARDCRAFT_OLD_SETTING: no longer used"
expect_line "$DOCKER_LOG" "docker compose pull"
expect_line "$DOCKER_LOG" "docker compose up -d --wait --remove-orphans"
expect_line "$work/out" "backup.sh was added"
expect_line "$work/out" "restore.sh was added"
[ -x "$folder/backup.sh" ] && [ -x "$folder/restore.sh" ] || fail "backup.sh and restore.sh were not added"

echo "update.sh --no-questions in a terminal asks nothing"
printf '' >"$work/answers"
in_terminal "$work/answers" "cd '$folder' && sh '$source/update.sh' --no-questions" >"$work/out"
cmp -s "$folder/.env" "$work/env.before" || fail ".env was changed"
expect_line "$work/out" "  BOARDCRAFT_SMTP_HOST: new"

echo "update.sh in a terminal asks and writes after a yes"
folder="$work/asked"
installation "$folder"
cp "$folder/.env" "$work/env.before"
# In the order of the questions: the OIDC name (required now), whether to set up
# the mail server, its settings, the folder for images (alone in its paragraph,
# so asked directly), whether to set up S3 (no), the test setting, the unused
# setting, the summary.
printf '%s\n' "Example Corp" "y" "smtp.test" "" "" "s3cret pw" "" "" "" "" "" "y" "y" >"$work/answers"
in_terminal "$work/answers" "cd '$folder' && sh '$source/update.sh'" >"$work/out"
expect_line "$folder/.env" "BOARDCRAFT_OIDC_NAME='Example Corp'"
expect_no_line "$folder/.env" "^#BOARDCRAFT_OIDC_NAME="
expect_line "$folder/.env" "BOARDCRAFT_SMTP_HOST=smtp.test"
expect_line "$folder/.env" "#BOARDCRAFT_SMTP_PORT=587"
expect_line "$folder/.env" "BOARDCRAFT_SMTP_PASSWORD='s3cret pw'"
expect_line "$folder/.env" "#BOARDCRAFT_MAIL_FROM=Boardcraft <boardcraft@example.com>"
expect_line "$folder/.env" "#BOARDCRAFT_FILES_DIR=/var/lib/boardcraft/files"
expect_line "$folder/.env" "#BOARDCRAFT_S3_BUCKET=boardcraft-images"
expect_line "$folder/.env" "#BOARDCRAFT_S3_SECRET_KEY="
expect_line "$work/out" "      BOARDCRAFT_S3_ENDPOINT"
expect_no_line "$work/out" "Value for BOARDCRAFT_S3_"
expect_line "$folder/.env" "BOARDCRAFT_TEST_REQUIRED=default-value"
expect_line "$folder/.env" "# A setting only the test knows."
expect_line "$folder/.env" "#BOARDCRAFT_OLD_SETTING=1"
expect_line "$folder/.env" "POSTGRES_PASSWORD='database password'"
expect_line "$folder/.env" "BOARDCRAFT_VERSION=1.0.0"
cmp -s "$folder/.env.previous" "$work/env.before" || fail ".env.previous is not the .env from before"
expect_line "$work/out" "  + BOARDCRAFT_SMTP_PASSWORD=(hidden)"
expect_no_line "$work/out" "s3cret"
[ "$(stat -c %a "$folder/.env")" = 600 ] || fail ".env is not private"

echo "update.sh asks nothing the second time"
printf '' >"$work/answers"
in_terminal "$work/answers" "cd '$folder' && sh '$source/update.sh'" >"$work/out"
expect_line "$work/out" ".env is current"
expect_no_line "$work/out" "backup.sh was"
expect_no_line "$work/out" "Value for"

echo "update.sh leaves .env as it was when the changes are declined"
folder="$work/declined"
installation "$folder"
cp "$folder/.env" "$work/env.before"
# The OIDC name, the mail server (no), the image folder, S3 (no), the test
# setting, the unused setting, the summary.
printf '%s\n' "" "" "" "" "" "n" "n" >"$work/answers"
in_terminal "$work/answers" "cd '$folder' && sh '$source/update.sh'" >"$work/out"
expect_no_line "$work/out" "Value for BOARDCRAFT_SMTP_"
cmp -s "$folder/.env" "$work/env.before" || fail ".env was changed"
[ ! -f "$folder/.env.previous" ] || fail ".env.previous was made"
expect_line "$work/out" ".env was left as it was; you will be asked again at the next update."

echo "update.sh refuses a value with a single quote and asks again"
folder="$work/quote"
installation "$folder"
printf '%s\n' "it's" "Its" "" "" "" "" "n" "y" >"$work/answers"
in_terminal "$work/answers" "cd '$folder' && sh '$source/update.sh'" >"$work/out"
expect_line "$work/out" "The value must not contain a single quote (')."
expect_line "$folder/.env" "BOARDCRAFT_OIDC_NAME=Its"

echo "update.sh finds the installation from where it is run or where it lies"
folder="$work/places"
installation "$folder"
(cd "$folder" && sh "$source/update.sh" </dev/null >"$work/out" 2>&1) || fail "run from the installation folder failed"
cp "$source/update.sh" "$folder/update.sh"
(cd "$work" && sh "$folder/update.sh" </dev/null >"$work/out" 2>&1) || fail "run by full path failed"
expect_line "$work/out" "Updating Boardcraft in $folder to the newest build of '1.0.0'"
(cd "$folder" && sh <"$source/update.sh" >"$work/out" 2>&1) || fail "run through a pipe failed"
expect_line "$work/out" "Updating Boardcraft in $folder to the newest build of '1.0.0'"
mkdir -p "$work/empty"
if (cd "$work/empty" && sh "$source/update.sh" </dev/null >"$work/out" 2>&1); then
  fail "run in an empty folder succeeded"
fi
expect_line "$work/out" "Run this script in the folder Boardcraft was installed into. Nothing was changed."
[ -z "$(ls -A "$work/empty")" ] || fail "files were made in the empty folder"

echo "update.sh sets only the version back when the pull fails"
folder="$work/pull"
installation "$folder"
printf '%s\n' "Example Corp" "" "" "" "" "n" "y" >"$work/answers"
in_terminal "$work/answers" "cd '$folder' && DOCKER_PULL_FAILS=1 sh '$source/update.sh' 2.0.0" >"$work/out"
expect_line "$work/out" "The version in .env is the one from before again."
expect_line "$folder/.env" "BOARDCRAFT_VERSION=1.0.0"
expect_line "$folder/.env" "BOARDCRAFT_OIDC_NAME='Example Corp'"

echo "update.sh --help"
sh "$source/update.sh" --help >"$work/out"
expect_line "$work/out" "  sh update.sh --no-questions  ask nothing, only name the settings to look at"

# --- install.sh ---------------------------------------------------------------

echo "install.sh into a subfolder"
folder="$work/install"
mkdir -p "$folder"
# Place, subfolder, version, port, address, password, start.
printf '%s\n' "2" "" "" "" "" "" "n" >"$work/answers"
answering "$work/answers" "cd '$folder' && sh '$repository/deploy/install.sh'" >"$work/out" 2>&1 || fail "install.sh failed: $(cat "$work/out")"
for file in compose.yaml .env update.sh backup.sh restore.sh data; do
  [ -e "$folder/boardcraft/$file" ] || fail "boardcraft/$file is missing"
done
for file in update.sh backup.sh restore.sh; do
  [ -x "$folder/boardcraft/$file" ] || fail "$file is not executable"
done
expect_line "$work/out" "  1) in this folder: $folder"

echo "install.sh again in the installation offers this folder"
printf '%s\n' "" "" "" "" "n" >"$work/answers"
answering "$work/answers" "cd '$folder/boardcraft' && sh '$repository/deploy/install.sh'" >"$work/out" 2>&1 || fail "install.sh failed: $(cat "$work/out")"
[ ! -e "$folder/boardcraft/boardcraft" ] || fail "a subfolder was made"
expect_line "$work/out" "Choose 1 or 2 [1]: Installing into $folder/boardcraft"

echo "install.sh into this folder, without update.sh at the source"
folder="$work/install-here"
mkdir -p "$folder"
rm "$source/update.sh"
printf '%s\n' "1" "" "" "" "" "n" >"$work/answers"
answering "$work/answers" "cd '$folder' && sh '$repository/deploy/install.sh'" >"$work/out" 2>&1 || fail "install.sh failed: $(cat "$work/out")"
[ -f "$folder/compose.yaml" ] && [ -f "$folder/.env" ] || fail "not installed into this folder"
[ ! -e "$folder/update.sh" ] || fail "update.sh is there"
expect_line "$work/out" "update.sh could not be downloaded. To fetch it later, run in $folder:"

if [ -s "$work/timeouts" ]; then
  fail "$(wc -l <"$work/timeouts") run(s) in a terminal waited for more answers"
fi

echo
if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed"
  exit 1
fi
echo "All checks passed"
