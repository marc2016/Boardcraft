#!/bin/sh
#
# Puts a backup made by backup.sh back: replaces the database and the uploaded
# images in ./files with those in the archive, then starts Boardcraft again. Run it
# in the folder that holds compose.yaml and .env, also on a new server after
# install.sh; the script itself may lie elsewhere:
#
#   sh restore.sh backups/boardcraft-20261212-030000.tar.gz
#   sh restore.sh --yes <archive>   ask nothing, e.g. from another script
#
# Everything on the boards since the backup is lost, so it asks first. .env is
# not changed: the one from the backup can be shown with  tar -xzOf <archive> .env
# A backup goes back into the same or a newer version of Boardcraft.

set -eu

source_url="${BOARDCRAFT_SOURCE:-https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy}"

confirmed=no
archive=""
for argument in "$@"; do
  case "$argument" in
    -y | --yes) confirmed=yes ;;
    -h | --help)
      if [ -f "$0" ]; then
        sed -n '3,/^$/p' "$0" | sed -e '/^$/d' -e 's/^# \{0,1\}//'
      else
        echo "See $source_url/restore.sh"
      fi
      exit 0
      ;;
    -*)
      echo "Unknown option: $argument" >&2
      exit 1
      ;;
    *)
      if [ -n "$archive" ]; then
        echo "Name one backup only." >&2
        exit 1
      fi
      archive="$argument"
      ;;
  esac
done
if [ -z "$archive" ]; then
  echo "Name the backup to restore, e.g.  sh restore.sh backups/boardcraft-20261212-030000.tar.gz" >&2
  exit 1
fi
if [ ! -f "$archive" ]; then
  echo "$archive was not found. Nothing was changed." >&2
  exit 1
fi
archive="$(cd "$(dirname "$archive")" && pwd)/$(basename "$archive")"

# The folder: the current one if it holds an installation, else the one the
# script lies in.
if [ ! -f compose.yaml ] || [ ! -f .env ]; then
  script_folder=""
  case "$0" in
    */*) [ -f "$0" ] && script_folder="$(cd "$(dirname "$0")" && pwd)" ;;
  esac
  if [ -n "$script_folder" ] && [ -f "$script_folder/compose.yaml" ] && [ -f "$script_folder/.env" ]; then
    cd "$script_folder"
  else
    echo "compose.yaml and .env were not found in $(pwd)${script_folder:+ nor in $script_folder}." >&2
    echo "Run this script in the folder Boardcraft was installed into. Nothing was changed." >&2
    exit 1
  fi
fi
if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo "Docker with the Compose plugin was not found." >&2
  exit 1
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
trap 'exit 130' INT TERM

# --- The archive --------------------------------------------------------------

if ! tar -xzf "$archive" -C "$work" 2>/dev/null \
  || [ ! -f "$work/backup-info" ] || [ ! -s "$work/database.sql" ]; then
  echo "$archive is not a backup made by backup.sh. Nothing was changed." >&2
  exit 1
fi

# info <name>: a value from the description of the backup.
info() {
  sed -n "s/^$1=//p" "$work/backup-info" | head -n 1
}

images="$(info images)"
if [ "$images" = yes ] && [ ! -f "$work/files.tar" ]; then
  echo "$archive lacks the images it should hold. Nothing was changed." >&2
  exit 1
fi

echo "Backup $archive"
echo "  made:     $(info date)"
echo "  version:  $(info version)"
if [ "$images" = yes ]; then
  echo "  holds:    the database and the uploaded images"
else
  echo "  holds:    the database only (images were in an S3 bucket)"
fi
echo "Installation: $(pwd), version $(sed -n 's/^BOARDCRAFT_VERSION=//p' .env | head -n 1)"
echo

# --- Asking -------------------------------------------------------------------

if [ "$confirmed" = no ]; then
  input=""
  if [ -t 0 ]; then
    input=/dev/stdin
  elif (: </dev/tty) 2>/dev/null; then
    input=/dev/tty
  fi
  if [ -z "$input" ]; then
    echo "Without a terminal, run it with --yes to restore. Nothing was changed." >&2
    exit 1
  fi
  echo "This replaces the boards, accounts and images of this installation with those"
  echo "of the backup. What was changed since the backup is lost."
  printf 'Replace the data of this installation with the backup? (y/n) [n]: '
  IFS= read -r answer <"$input" || answer=""
  case "$answer" in
    y* | Y* | j* | J*) ;;
    *)
      echo "Nothing was changed."
      exit 0
      ;;
  esac
fi

# --- Restoring ----------------------------------------------------------------

# failed <what>: stops with the way to try again.
failed() {
  echo >&2
  echo "$1 Boardcraft was left stopped." >&2
  echo "Look at  docker compose logs postgres  and run the restore again." >&2
  exit 1
}

echo "Stopping the server and the frontend"
docker compose stop server frontend
echo "Starting the database"
docker compose up -d --wait postgres || failed "The database did not start."

echo "Replacing the database"
# shellcheck disable=SC2016 # expanded inside the container
docker compose exec -T postgres sh -c \
  'dropdb -U "$POSTGRES_USER" --if-exists --force "$POSTGRES_DB" && createdb -U "$POSTGRES_USER" "$POSTGRES_DB"' \
  || failed "The database could not be emptied."
# shellcheck disable=SC2016 # expanded inside the container
docker compose exec -T postgres sh -c \
  'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null' <"$work/database.sql" \
  || failed "The dump could not be read into the database."

if [ "$images" = yes ]; then
  echo "Replacing the uploaded images"
  docker compose run --rm --no-deps -T --entrypoint sh files -c \
    'find /files -mindepth 1 -maxdepth 1 -exec rm -rf {} + && tar -xf - -C /files && chown -R 10001:10001 /files' \
    <"$work/files.tar" || failed "The images could not be written to ./files."
else
  echo "The images are in an S3 bucket and were not touched."
fi

echo "Starting Boardcraft"
if docker compose up -d --wait; then
  echo
  echo "Restored. .env was not changed; the one from the backup can be shown with:"
  echo "  tar -xzOf $archive .env"
else
  echo >&2
  echo "The containers did not all become healthy. Look at the logs:" >&2
  echo "  docker compose logs --tail 50 server" >&2
  echo "A backup from a newer version of Boardcraft needs that version: set it in .env" >&2
  echo "(BOARDCRAFT_VERSION) and run  sh update.sh" >&2
  exit 1
fi
