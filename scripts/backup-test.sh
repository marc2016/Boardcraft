#!/bin/sh
#
# Tests deploy/backup.sh and deploy/restore.sh without a server: a stub `docker`
# on PATH plays the database and the files service. It prints a dump, streams a
# local folder as the images, and keeps what a restore feeds it, so that the
# test can compare. The question of the restore is answered through a pseudo
# terminal made by `script` (util-linux).
#
#   scripts/backup-test.sh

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

# in_terminal <answer> <command>: runs the command in a pseudo terminal, types the
# answer after a pause, and prints what the terminal showed. Stopped after a
# minute if it waits for more.
in_terminal() {
  { sleep 1; printf '%s\n' "$1"; } | {
    status=0
    timeout 60 script -qec "$2" /dev/null || status=$?
    if [ "$status" = 124 ]; then
      echo "  FAIL: stopped after a minute, still waiting for an answer: $2" >&2
      echo "$2" >>"$work/timeouts"
    fi
    sleep 0.2
  } | tr -d '\r'
}

bin="$work/bin"
mkdir -p "$bin"
cat >"$bin/docker" <<'STUB'
#!/bin/sh
# What the scripts run, in short: a script given to sh -c only by what it runs.
case "$*" in
  *" -c "*) echo "docker ${*%% -c *} -c ($(echo "$*" | grep -o 'pg_dump\|dropdb\|psql\|find /files' | head -n 1))" >>"$DOCKER_LOG" ;;
  *) echo "docker $*" >>"$DOCKER_LOG" ;;
esac
case "$*" in
  "compose exec -T postgres sh -c "*pg_dump*)
    if [ -n "${DATABASE_DOWN:-}" ]; then echo 'service "postgres" is not running' >&2; exit 1; fi
    echo "-- the dump of $DUMP_MARK"
    ;;
  "compose exec -T postgres sh -c "*psql*) cat >"$STUB_OUT/restored.sql" ;;
  "compose run --rm --no-deps -T --entrypoint tar files "*) tar -cf - -C "$IMAGES" . ;;
  "compose run --rm --no-deps -T --entrypoint sh files "*) cat >"$STUB_OUT/restored-files.tar" ;;
esac
exit 0
STUB
chmod +x "$bin/docker"
export PATH="$bin:$PATH"
export DOCKER_LOG="$work/docker.log"
export STUB_OUT="$work/stub"
export IMAGES="$work/pictures"
mkdir -p "$STUB_OUT" "$IMAGES/ab"
echo "picture" >"$IMAGES/ab/one.png"

# installation <folder>: a folder as install.sh leaves it.
installation() {
  mkdir -p "$1/data" "$1/files"
  cp "$repository/deploy/compose.yaml" "$repository/deploy/backup.sh" "$repository/deploy/restore.sh" "$1/"
  sed -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD='database password'/" \
    -e 's/^BOARDCRAFT_VERSION=.*/BOARDCRAFT_VERSION=1.0.0/' \
    "$repository/deploy/.env.example" >"$1/.env"
  chmod 600 "$1/.env"
}

# --- backup.sh ----------------------------------------------------------------

echo "backup.sh writes one private archive with dump, images, .env and compose.yaml"
folder="$work/server"
installation "$folder"
: >"$DOCKER_LOG"
export DUMP_MARK="the first day"
(cd "$folder" && sh backup.sh </dev/null >"$work/out" 2>&1) || fail "backup.sh failed: $(cat "$work/out")"
archive="$(find "$folder/backups" -name 'boardcraft-*.tar.gz' | head -n 1)"
if [ -z "$archive" ]; then
  fail "no archive in backups/"
  archive="$work/missing"
else
  tar -tzf "$archive" | sort >"$work/entries"
  printf '%s\n' .env backup-info compose.yaml database.sql files.tar | sort >"$work/expected"
  cmp -s "$work/entries" "$work/expected" || fail "the archive holds: $(tr '\n' ' ' <"$work/entries")"
  [ "$(stat -c %a "$archive")" = 600 ] || fail "the archive is not private"
  [ "$(stat -c %a "$folder/backups")" = 700 ] || fail "backups/ is not private"
  tar -xzOf "$archive" database.sql >"$work/sql"
  expect_line "$work/sql" "-- the dump of the first day"
  tar -xzOf "$archive" files.tar | tar -tf - >"$work/image-list"
  expect_line "$work/image-list" "./ab/one.png"
  tar -xzOf "$archive" backup-info >"$work/info"
  expect_line "$work/info" "version=1.0.0"
  expect_line "$work/info" "images=yes"
  tar -xzOf "$archive" .env | cmp -s - "$folder/.env" || fail ".env in the archive differs"
fi
[ -z "$(find "$folder/backups" -name '*.partial')" ] || fail "a partial archive was left"
expect_line "$DOCKER_LOG" "docker compose exec -T postgres sh -c (pg_dump)"
expect_line "$DOCKER_LOG" "docker compose run --rm --no-deps -T --entrypoint tar files -cf - -C /files ."
expect_no_line "$DOCKER_LOG" "stop"

echo "backup.sh leaves out images kept in a bucket"
folder="$work/bucket"
installation "$folder"
printf "BOARDCRAFT_FILES_DIR=''\nBOARDCRAFT_S3_BUCKET=boardcraft-images\n" >>"$folder/.env"
: >"$DOCKER_LOG"
(cd "$folder" && sh backup.sh --to "$work/elsewhere" </dev/null >"$work/out" 2>&1) || fail "backup.sh failed: $(cat "$work/out")"
bucket_archive="$(find "$work/elsewhere" -name 'boardcraft-*.tar.gz' | head -n 1)"
if [ -n "$bucket_archive" ]; then
  tar -tzf "$bucket_archive" >"$work/entries"
  expect_no_line "$work/entries" "files.tar"
  expect_line "$work/entries" "database.sql"
else
  fail "no archive in the folder given with --to"
fi
expect_line "$work/out" "in this backup. Back up the bucket boardcraft-images on its own."
expect_no_line "$DOCKER_LOG" "entrypoint tar"

echo "backup.sh writes nothing when the database is down"
folder="$work/down"
installation "$folder"
if (cd "$folder" && DATABASE_DOWN=1 sh backup.sh </dev/null >"$work/out" 2>&1); then
  fail "backup.sh succeeded without a database"
fi
expect_line "$work/out" "No backup was written."
[ -z "$(ls -A "$folder/backups")" ] || fail "files were left in backups/"

echo "backup.sh --keep removes the oldest backups only"
folder="$work/keep"
installation "$folder"
mkdir -p "$folder/backups"
for day in 01 02 03 04 05; do
  : >"$folder/backups/boardcraft-202601$day-030000.tar.gz"
done
: >"$folder/backups/notes.txt"
(cd "$folder" && sh backup.sh --keep 3 </dev/null >"$work/out" 2>&1) || fail "backup.sh --keep failed: $(cat "$work/out")"
[ "$(find "$folder/backups" -name 'boardcraft-*.tar.gz' | wc -l)" = 3 ] || fail "not three backups left"
[ -f "$folder/backups/boardcraft-20260105-030000.tar.gz" ] || fail "the newest older backup was removed"
[ ! -f "$folder/backups/boardcraft-20260103-030000.tar.gz" ] || fail "an old backup is still there"
[ -f "$folder/backups/notes.txt" ] || fail "another file was removed"
if (cd "$folder" && sh backup.sh --keep 0 </dev/null >"$work/out" 2>&1); then
  fail "--keep 0 was accepted"
fi

echo "backup.sh finds the installation where it lies, and stops elsewhere"
(cd "$work" && sh "$work/server/backup.sh" </dev/null >"$work/out" 2>&1) || fail "run by full path failed"
expect_line "$work/out" "Backing up Boardcraft in $work/server"
mkdir -p "$work/empty"
if (cd "$work/empty" && sh "$repository/deploy/backup.sh" </dev/null >"$work/out" 2>&1); then
  fail "run in an empty folder succeeded"
fi
[ -z "$(ls -A "$work/empty")" ] || fail "files were made in the empty folder"

# --- restore.sh ---------------------------------------------------------------

folder="$work/server"
cp "$folder/.env" "$work/env.before"

echo "restore.sh without a terminal and without --yes changes nothing"
: >"$DOCKER_LOG"
if (cd "$folder" && sh restore.sh "$archive" </dev/null >"$work/out" 2>&1); then
  fail "restore.sh succeeded without a terminal"
fi
expect_line "$work/out" "Without a terminal, run it with --yes to restore. Nothing was changed."
expect_line "$work/out" "  version:  1.0.0"
[ ! -s "$DOCKER_LOG" ] || expect_no_line "$DOCKER_LOG" "stop"

echo "restore.sh in a terminal does nothing on no"
: >"$DOCKER_LOG"
in_terminal "" "cd '$folder' && sh restore.sh '$archive'" >"$work/out"
expect_line "$work/out" "Nothing was changed."
expect_no_line "$DOCKER_LOG" "stop"

echo "restore.sh refuses a file that is not a backup"
echo "no archive" >"$work/other.tar.gz"
if (cd "$folder" && sh restore.sh --yes "$work/other.tar.gz" </dev/null >"$work/out" 2>&1); then
  fail "restore.sh took a file that is not a backup"
fi
expect_line "$work/out" "$work/other.tar.gz is not a backup made by backup.sh. Nothing was changed."
expect_no_line "$DOCKER_LOG" "stop"

echo "restore.sh in a terminal restores after a yes"
: >"$DOCKER_LOG"
rm -f "$STUB_OUT/restored.sql" "$STUB_OUT/restored-files.tar"
in_terminal "y" "cd '$folder' && sh restore.sh '$archive'" >"$work/out"
expect_line "$work/out" "Restored. .env was not changed; the one from the backup can be shown with:"
cat >"$work/expected" <<'EOF'
docker compose stop server frontend
docker compose up -d --wait postgres
docker compose exec -T postgres sh -c (dropdb)
docker compose exec -T postgres sh -c (psql)
docker compose run --rm --no-deps -T --entrypoint sh files -c (find /files)
docker compose up -d --wait
EOF
grep -v '^docker compose version' "$DOCKER_LOG" >"$work/calls"
cmp -s "$work/calls" "$work/expected" || fail "the calls were: $(tr '\n' ';' <"$work/calls")"
if [ -f "$STUB_OUT/restored.sql" ]; then
  expect_line "$STUB_OUT/restored.sql" "-- the dump of the first day"
else
  fail "no dump was fed to psql"
fi
if [ -f "$STUB_OUT/restored-files.tar" ]; then
  tar -tf "$STUB_OUT/restored-files.tar" >"$work/image-list"
  expect_line "$work/image-list" "./ab/one.png"
else
  fail "no images were fed to the files service"
fi
cmp -s "$folder/.env" "$work/env.before" || fail ".env was changed"

echo "restore.sh --yes restores a backup without images into another installation"
folder="$work/new-server"
installation "$folder"
cp "$folder/.env" "$work/env.before"
: >"$DOCKER_LOG"
(cd "$folder" && sh restore.sh --yes "$bucket_archive" </dev/null >"$work/out" 2>&1) || fail "restore.sh --yes failed: $(cat "$work/out")"
expect_line "$work/out" "The images are in an S3 bucket and were not touched."
expect_line "$DOCKER_LOG" "docker compose exec -T postgres sh -c (psql)"
expect_no_line "$DOCKER_LOG" "entrypoint sh files"
cmp -s "$folder/.env" "$work/env.before" || fail ".env was changed"

echo "backup.sh and restore.sh --help"
sh "$repository/deploy/backup.sh" --help >"$work/out"
expect_line "$work/out" "  sh backup.sh --keep 7          then delete all but the newest 7 backups there"
sh "$repository/deploy/restore.sh" --help >"$work/out"
expect_line "$work/out" "  sh restore.sh --yes <archive>   ask nothing, e.g. from another script"

if [ -s "$work/timeouts" ]; then
  fail "$(wc -l <"$work/timeouts") run(s) in a terminal waited for more answers"
fi

echo
if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed"
  exit 1
fi
echo "All checks passed"
