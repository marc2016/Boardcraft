#!/bin/sh
#
# Updates a Boardcraft that was set up with install.sh or by hand: fetches the
# current compose.yaml, backup.sh and restore.sh, asks about settings in .env
# that are new, now required or no longer used, pulls the images of the version
# set in .env and restarts the containers that changed. Run it in the folder
# that holds compose.yaml and .env; the script itself may lie elsewhere or come
# through a pipe:
#
#   sh update.sh                 in a terminal: a menu to update, switch the version,
#                                back up, restore, see the status and the logs, and
#                                switch automatic updates on or off (Enter updates)
#   sh update.sh --update        update to the newest build of the version in .env
#   sh update.sh 1.2.3           switch to another version (a release, latest or edge)
#   sh update.sh --keep-compose  leave compose.yaml as it is, e.g. if you changed it
#   sh update.sh --no-questions  ask nothing, only name the settings to look at
#   sh update.sh --auto          what automatic updates run: ask nothing, write to
#                                update.log, back up before restarting changed images
#
# First it fetches the newest update.sh: when the one in the folder is older, it
# is replaced and the new one does the run. Without a terminal, e.g. from a
# timer, it shows no menu and asks nothing. It changes .env only after showing
# every change and getting a yes, and keeps the .env from before as
# .env.previous; the compose.yaml it replaces is kept as compose.yaml.previous.
# The database in ./data is kept; the server brings it up to date when it starts.

set -eu

source_url="${BOARDCRAFT_SOURCE:-https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy}"
tags_url="${BOARDCRAFT_TAGS:-https://api.github.com/repos/marc2016/Boardcraft/tags}"

keep_compose=no
questions=yes
auto=no
version=""
for argument in "$@"; do
  case "$argument" in
    --keep-compose) keep_compose=yes ;;
    --no-questions) questions=no ;;
    --update) ;;
    --auto)
      auto=yes
      questions=no
      ;;
    -h | --help)
      if [ -f "$0" ]; then
        sed -n '3,/^$/p' "$0" | sed -e '/^$/d' -e 's/^# \{0,1\}//'
      else
        echo "See $source_url/update.sh"
      fi
      exit 0
      ;;
    -*)
      echo "Unknown option: $argument" >&2
      exit 1
      ;;
    *) version="$argument" ;;
  esac
done

# The folder: the current one if it holds an installation, else the one the
# script lies in (a timer may call it by its full path from elsewhere).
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

# An automatic update writes to update.log, which keeps its last 2000 lines.
if [ "$auto" = yes ]; then
  if [ -f update.log ] && [ "$(wc -l <update.log)" -gt 2000 ]; then
    tail -n 2000 update.log >update.log.new && mv update.log.new update.log
  fi
  exec >>update.log 2>&1
  if [ -z "${BOARDCRAFT_SELF_UPDATED:-}" ]; then
    echo
    echo "=== $(date '+%Y-%m-%d %H:%M:%S') automatic update"
  fi
fi

# --- The newest update.sh -----------------------------------------------------
#
# The copy in the folder is brought up to date. When the running script is an
# older file, the new one does the run in its place, once.

if [ -z "${BOARDCRAFT_SELF_UPDATED:-}" ]; then
  newest="$(mktemp)"
  if curl -fsSL -o "$newest" "$source_url/update.sh" 2>/dev/null && [ -s "$newest" ]; then
    running_older=no
    if [ -f "$0" ] && ! cmp -s "$0" "$newest"; then running_older=yes; fi
    if [ ! -f update.sh ] || ! cmp -s update.sh "$newest"; then
      [ -f update.sh ] && verb=replaced || verb=added
      cp "$newest" update.sh.new
      chmod 755 update.sh.new
      mv update.sh.new update.sh
      echo "update.sh was $verb by the newest one"
    fi
    if [ "$running_older" = yes ]; then
      rm -f "$newest"
      echo "Starting the newest update.sh"
      export BOARDCRAFT_SELF_UPDATED=1
      exec sh ./update.sh "$@"
    fi
  else
    echo "The newest update.sh could not be downloaded; going on with this one." >&2
  fi
  rm -f "$newest"
fi

if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo "Docker with the Compose plugin was not found." >&2
  exit 1
fi

# Answers come from the terminal, also when the script arrives on standard input
# (curl ... | sh). Without one, nothing is asked.
input=""
if [ "$questions" = yes ]; then
  if [ -t 0 ]; then
    input=/dev/stdin
  elif (: </dev/tty) 2>/dev/null; then
    input=/dev/tty
  fi
fi

work="$(mktemp -d)"
restore_echo() {
  if [ -n "$input" ]; then stty echo <"$input" 2>/dev/null || true; fi
}
trap 'restore_echo; rm -rf "$work"' EXIT
trap 'exit 130' INT TERM

# ask <question> <default>: prints the answer, or the default for an empty one.
ask() {
  printf '%s [%s]: ' "$1" "$2" >&2
  IFS= read -r answer <"$input" || answer=""
  printf '%s' "${answer:-$2}"
}

# ask_secret <question>: like ask without a default, without showing what is typed.
ask_secret() {
  printf '%s: ' "$1" >&2
  stty -echo <"$input" 2>/dev/null || true
  IFS= read -r answer <"$input" || answer=""
  stty echo <"$input" 2>/dev/null || true
  echo >&2
  printf '%s' "$answer"
}

# setting <name>: the value the name has in .env, without quotes.
setting() {
  sed -n "s/^$1=//p" .env | head -n 1 | sed "s/^'\(.*\)'\$/\1/"
}

# backup_env: keeps the .env from before this run as .env.previous, once.
backed_up=no
backup_env() {
  if [ "$backed_up" = no ]; then
    cp -p .env .env.previous
    backed_up=yes
  fi
}

# replace_env <awk program>: rewrites .env through a temporary file.
replace_env() {
  awk "$1" .env >.env.new
  chmod 600 .env.new
  mv .env.new .env
}

# --- Settings ---------------------------------------------------------------
#
# The template is the list of settings Boardcraft knows. Each setting becomes one
# record: name, required or optional (commented out in the template), the
# template's line, its own description, the description to show (for a
# setting without one, the comment that opens its paragraph) and the number of
# its paragraph. Fields are separated by \037, lines of a description by \036.

sep="$(printf '\037')"

# quote_value <value>: the value as it is written to .env.
quote_value() {
  case "$1" in
    *[!A-Za-z0-9_./:@-]*) printf "'%s'" "$1" ;;
    *) printf '%s' "$1" ;;
  esac
}

# is_secret <name>: whether the value is not to be shown.
is_secret() {
  case "$1" in
    *PASSWORD* | *SECRET*) return 0 ;;
    *) return 1 ;;
  esac
}

# show_description <text>: prints a description, indented.
show_description() {
  if [ -n "$1" ]; then printf '%s\n' "$1" | tr '\036' '\n' | sed 's/^/    /'; fi
}

# ask_value <name> <offered value>: asks until the value has no single quote, and
# prints it as it is written to .env.
ask_value() {
  while :; do
    if is_secret "$1"; then
      value="$(ask_secret "Value for $1 (typed without being shown${2:+, empty: $2})")"
      value="${value:-$2}"
    else
      value="$(ask "Value for $1" "$2")"
    fi
    case "$value" in
      *"'"*) echo "The value must not contain a single quote (')." >&2 ;;
      *) break ;;
    esac
  done
  quote_value "$value"
}

# ask_optional_value <name> <example>: like ask_value, but an empty answer leaves
# the setting out and prints nothing.
ask_optional_value() {
  while :; do
    if is_secret "$1"; then
      value="$(ask_secret "Value for $1 (typed without being shown, empty: leave it out)")"
    else
      printf 'Value for %s (empty: leave it out%s): ' "$1" "${2:+, e.g. $2}" >&2
      IFS= read -r value <"$input" || value=""
    fi
    case "$value" in
      *"'"*) echo "The value must not contain a single quote (')." >&2 ;;
      *) break ;;
    esac
  done
  if [ -n "$value" ]; then quote_value "$value"; fi
}

# add_edit <kind> <name> <line> <description> <summary>: records a change to .env.
add_edit() {
  printf '%s\037%s\037%s\037%s\037%s\n' "$1" "$2" "$3" "$4" "$5" >>"$work/edits"
}

# new_optional <paragraph>: the optional settings of that paragraph of the
# template that .env does not mention, one name per line.
new_optional() {
  awk -F "$sep" -v p="$1" '$6 == p && $2 == "optional" { print $1 }' "$work/settings" |
    while IFS= read -r candidate; do
      grep -q "^#\{0,1\}$candidate=" .env || printf '%s\n' "$candidate"
    done
}

# paragraph_description <paragraph>: the description that opens that paragraph.
paragraph_description() {
  awk -F "$sep" -v p="$1" '$6 == p && $5 != "" { print $5; exit }' "$work/settings"
}

compare_settings() {
  if ! curl -fsSL -o "$work/template" "$source_url/.env.example" 2>/dev/null; then
    echo "The settings template could not be downloaded; .env was not compared with it." >&2
    return 0
  fi

  awk '
    function flush_name(line,   n) {
      n = line; sub(/^#/, "", n); sub(/=.*/, "", n); return n
    }
    /^[ \t]*$/ { description = ""; group = ""; opened = 0; paragraph++; next }
    /^#?[A-Z][A-Z0-9_]*=/ {
      name = flush_name($0)
      if (!opened) { group = description; opened = 1 }
      if (!(name in seen)) {
        seen[name] = 1
        kind = ($0 ~ /^#/) ? "optional" : "required"
        shown = (description != "") ? description : group
        printf "%s\037%s\037%s\037%s\037%s\037%d\n", name, kind, $0, description, shown, paragraph
      }
      description = ""
      next
    }
    /^#/ {
      text = $0; sub(/^# ?/, "", text)
      description = (description == "") ? text : description "\036" text
    }
  ' "$work/template" >"$work/settings"
  cut -d "$sep" -f 1 "$work/settings" >"$work/names"

  : >"$work/edits"
  new_list=""
  required_list=""
  unused_list=""

  # Optional settings come in paragraphs that belong together, such as those of a
  # mail server. When a paragraph brings several new ones, one question decides
  # whether to set them up at all; "no" adds them all as comments.
  asked_paragraph=""
  set_up=yes
  while IFS="$sep" read -r name kind line own shown paragraph <&3; do
    if grep -q "^$name=" .env; then
      continue
    fi
    example="${line#*=}"
    if grep -q "^#$name=" .env; then
      [ "$kind" = required ] || continue
      required_list="$required_list $name"
      [ -n "$input" ] || continue
      echo
      echo "$name is only commented out in .env, but is required now:"
      show_description "$shown"
      written="$(ask_value "$name" "$(sed -n "s/^#$name=//p" .env | head -n 1 | sed "s/^'\(.*\)'\$/\1/")")"
      summary="$name=$written"
      if is_secret "$name"; then summary="$name=(hidden)"; fi
      add_edit set "$name" "$name=$written" "" "  ~ $summary   (was commented out)"
      continue
    fi
    new_list="$new_list $name"
    [ -n "$input" ] || continue
    if [ "$kind" = required ]; then
      echo
      echo "New setting $name:"
      show_description "$shown"
      offered="$(printf '%s' "$example" | sed "s/^'\(.*\)'\$/\1/")"
      # The key that encrypts stored API keys is made here; Enter takes it.
      if [ "$name" = BOARDCRAFT_ENCRYPTION_KEY ] && [ -z "$offered" ]; then
        offered="$(head -c 32 /dev/urandom | base64 | tr -d '\n')"
      fi
      written="$(ask_value "$name" "$offered")"
      summary="$name=$written"
      if is_secret "$name"; then summary="$name=(hidden)"; fi
      add_edit add "$name" "$name=$written" "$own" "  + $summary"
    else
      if [ "$paragraph" != "$asked_paragraph" ]; then
        asked_paragraph="$paragraph"
        set_up=yes
        new_optional "$paragraph" >"$work/group"
        if [ "$(wc -l <"$work/group")" -gt 1 ]; then
          echo
          echo "New optional settings that belong together:"
          show_description "$(paragraph_description "$paragraph")"
          sed 's/^/      /' "$work/group"
          case "$(ask "Set them up now? (y/n)" "n")" in
            y* | Y* | j* | J*) ;;
            *) set_up=no ;;
          esac
        fi
      fi
      if [ "$set_up" = no ]; then
        add_edit add "$name" "$line" "$own" "  + $line   (left out, as a comment)"
        continue
      fi
      echo
      echo "New optional setting $name:"
      show_description "$shown"
      written="$(ask_optional_value "$name" "$example")"
      if [ -n "$written" ]; then
        summary="$name=$written"
        if is_secret "$name"; then summary="$name=(hidden)"; fi
        add_edit add "$name" "$name=$written" "$own" "  + $summary"
      else
        add_edit add "$name" "$line" "$own" "  + $line   (left out, as a comment)"
      fi
    fi
  done 3<"$work/settings"

  sed -n 's/^\([A-Z][A-Z0-9_]*\)=.*/\1/p' .env | sort -u >"$work/set"
  while IFS= read -r name <&3; do
    if grep -qx "$name" "$work/names"; then
      continue
    fi
    unused_list="$unused_list $name"
    [ -n "$input" ] || continue
    echo
    echo "$name is set in .env, but Boardcraft no longer uses it."
    drop="$(ask "Comment it out? (y/n)" "n")"
    case "$drop" in
      y* | Y* | j* | J*) add_edit drop "$name" "" "" "  - $name   (commented out)" ;;
    esac
  done 3<"$work/set"

  if [ -z "$input" ]; then
    if [ -n "$new_list$required_list$unused_list" ]; then
      echo
      echo "Settings to look at in .env (see $source_url/.env.example):"
      for name in $new_list; do echo "  $name: new"; done
      for name in $required_list; do echo "  $name: commented out, but required now"; done
      for name in $unused_list; do echo "  $name: no longer used"; done
      echo "Run  sh update.sh  in a terminal to be asked about them."
      echo
    fi
    return 0
  fi

  if [ ! -s "$work/edits" ]; then
    if [ -n "$new_list$required_list$unused_list" ]; then echo; fi
    echo ".env is current"
    return 0
  fi

  echo
  echo "Changes to .env:"
  cut -d "$sep" -f 5 "$work/edits"
  confirm="$(ask "Write these changes to .env? (y/n)" "y")"
  case "$confirm" in
    y* | Y* | j* | J*) ;;
    *)
      echo ".env was left as it was; you will be asked again at the next update."
      return 0
      ;;
  esac

  cp -p .env "$work/env"
  added=no
  while IFS="$sep" read -r kind name line own summary <&4; do
    case "$kind" in
      set)
        BC_NAME="$name" BC_LINE="$line" awk '
          !done && index($0, "#" ENVIRON["BC_NAME"] "=") == 1 { print ENVIRON["BC_LINE"]; done = 1; next }
          { print }
        ' "$work/env" >"$work/env.new"
        mv "$work/env.new" "$work/env"
        ;;
      drop)
        sed "s/^$name=/#$name=/" "$work/env" >"$work/env.new"
        mv "$work/env.new" "$work/env"
        ;;
      add)
        if [ "$added" = no ]; then
          if [ -s "$work/env" ] && [ -n "$(tail -c 1 "$work/env")" ]; then echo >>"$work/env"; fi
          added=yes
          if [ -z "$own" ]; then echo >>"$work/env"; fi
        fi
        if [ -n "$own" ]; then
          echo >>"$work/env"
          printf '%s\n' "$own" | tr '\036' '\n' | sed 's/^/# /' >>"$work/env"
        fi
        printf '%s\n' "$line" >>"$work/env"
        ;;
    esac
  done 4<"$work/edits"

  backup_env
  cp "$work/env" .env.new
  chmod 600 .env.new
  mv .env.new .env
  echo "Written to .env; the one before is kept as .env.previous"
}


# --- Updating -----------------------------------------------------------------

# image_ids: each image of compose.yaml with the id of its local copy.
image_ids() {
  for image in $(docker compose config --images 2>/dev/null); do
    printf '%s %s\n' "$image" "$(docker image inspect -f '{{.Id}}' "$image" 2>/dev/null || echo none)"
  done
}

# run_update: the update itself. It ends with exit on a failure, so the menu
# runs it in a subshell.
run_update() {
  old_version_line="$(grep '^BOARDCRAFT_VERSION=' .env | head -n 1 || true)"
  switched=no
  if [ -n "$version" ]; then
    version="${version#v}"
    backup_env
    switched=yes
    if [ -n "$old_version_line" ]; then
      BC_LINE="BOARDCRAFT_VERSION=$version" replace_env '
        /^BOARDCRAFT_VERSION=/ { print ENVIRON["BC_LINE"]; next }
        { print }
      '
    else
      printf '\nBOARDCRAFT_VERSION=%s\n' "$version" >>.env
    fi
  fi
  version="$(setting BOARDCRAFT_VERSION)"
  echo "Updating Boardcraft in $(pwd) to the newest build of '${version:-latest}'"

  compose_changed=no
  if [ "$keep_compose" = no ]; then
    if curl -fsSL -o compose.yaml.new "$source_url/compose.yaml"; then
      if cmp -s compose.yaml compose.yaml.new; then
        rm compose.yaml.new
        echo "compose.yaml is current"
      else
        cp compose.yaml compose.yaml.previous
        mv compose.yaml.new compose.yaml
        compose_changed=yes
        echo "compose.yaml was replaced; the one before is kept as compose.yaml.previous"
      fi
    else
      rm -f compose.yaml.new
      echo "compose.yaml could not be downloaded; going on with the one that is here." >&2
    fi
  fi

  # backup.sh and restore.sh hold no settings: they are added or replaced without
  # a question.
  for helper in backup.sh restore.sh; do
    if curl -fsSL -o "$helper.new" "$source_url/$helper" 2>/dev/null; then
      if [ -f "$helper" ] && cmp -s "$helper" "$helper.new"; then
        rm "$helper.new"
      else
        [ -f "$helper" ] && verb=replaced || verb=added
        mv "$helper.new" "$helper"
        chmod +x "$helper"
        echo "$helper was $verb"
      fi
    else
      rm -f "$helper.new"
      echo "$helper could not be downloaded; going on without it." >&2
    fi
  done

  compare_settings

  if ! docker compose config --quiet; then
    echo "compose.yaml and .env do not fit together; nothing was changed in the running containers." >&2
    exit 1
  fi
  image_ids >"$work/images.before"

  if ! docker compose pull; then
    echo >&2
    echo "The images could not be pulled; the running containers were left as they are." >&2
    if [ "$switched" = yes ]; then
      if [ -n "$old_version_line" ]; then
        BC_LINE="$old_version_line" replace_env '
          /^BOARDCRAFT_VERSION=/ { print ENVIRON["BC_LINE"]; next }
          { print }
        '
      else
        replace_env '!/^BOARDCRAFT_VERSION=/ { print }'
      fi
      echo "The version in .env is the one from before again." >&2
    fi
    if [ "${version:-latest}" = latest ]; then
      echo "Before the first release there is no 'latest' image: run  sh update.sh edge" >&2
    fi
    echo "If the packages are private, sign in first with 'docker login ghcr.io'." >&2
    exit 1
  fi

  # An automatic update makes a backup before it restarts anything, and leaves
  # the containers alone when nothing changed.
  if [ "$auto" = yes ]; then
    image_ids >"$work/images.after"
    if [ "$compose_changed" = no ] && cmp -s "$work/images.before" "$work/images.after"; then
      echo "Nothing new: the images and compose.yaml are the same as before."
      return 0
    fi
    if [ ! -f backup.sh ]; then
      echo "backup.sh is missing, so no backup could be made; the running containers were left as they are." >&2
      exit 1
    fi
    echo "Something changed; making a backup into backups/auto first"
    if ! sh ./backup.sh --to backups/auto --keep 7; then
      echo "The backup failed; the running containers were left as they are." >&2
      exit 1
    fi
  fi

  # Only containers whose image or settings changed are started anew.
  if docker compose up -d --wait --remove-orphans; then
    echo
    docker compose ps --format 'table {{.Service}}\t{{.Image}}\t{{.Status}}'
    echo
    echo "Boardcraft is up to date. Images that are no longer used can be removed with:"
    echo "  docker image prune"
  else
    echo >&2
    echo "The containers did not all become healthy. Look at the logs:" >&2
    echo "  docker compose logs --tail 50" >&2
    if [ -f compose.yaml.previous ]; then
      echo "To go back to the compose.yaml from before: mv compose.yaml.previous compose.yaml" >&2
    fi
    exit 1
  fi
}

# --- Automatic updates ----------------------------------------------------------
#
# A line in the user's crontab runs `update.sh --auto` in this folder every day.
# It ends with a marker naming the folder, so that each installation has its own.

auto_marker="# boardcraft auto-update $(pwd)"

# auto_lines <keep|drop>: the crontab without (drop) or only with (keep) this
# folder's line.
auto_lines() {
  crontab -l 2>/dev/null | awk -v m="$auto_marker" -v want="$1" '
    { mine = length($0) >= length(m) && substr($0, length($0) - length(m) + 1) == m }
    (want == "keep") == mine { print }
  ' || true
}

# auto_state: "on, every day at HH:MM", "off" or why it cannot be known.
auto_state() {
  if ! command -v crontab >/dev/null 2>&1; then
    echo "not available (crontab was not found)"
    return 0
  fi
  line="$(auto_lines keep | head -n 1)"
  if [ -z "$line" ]; then
    echo "off"
    return 0
  fi
  printf '%s\n' "$line" | awk '{ printf "on, every day at %02d:%02d\n", $2, $1 }'
}

switch_auto() {
  if ! command -v crontab >/dev/null 2>&1; then
    echo "crontab was not found. Install cron, or let a timer of your own run every day:"
    echo "  cd '$(pwd)' && sh update.sh --auto"
    return 0
  fi
  auto_lines drop >"$work/crontab"
  if [ -n "$(auto_lines keep)" ]; then
    crontab "$work/crontab"
    echo "Automatic updates are off."
    return 0
  fi
  case "$(pwd)" in
    *"'"* | *%*)
      echo "The folder name holds ' or %, which a crontab line cannot carry. Nothing was changed." >&2
      return 0
      ;;
  esac
  while :; do
    at="$(ask "Time of day for the automatic update (HH:MM)" "04:00")"
    case "$at" in
      [0-9]:[0-5][0-9] | [01][0-9]:[0-5][0-9] | 2[0-3]:[0-5][0-9]) break ;;
      *) echo "Type a time such as 04:00." >&2 ;;
    esac
  done
  hour="$(printf '%s' "${at%%:*}" | sed 's/^0\(.\)/\1/')"
  minute="$(printf '%s' "${at#*:}" | sed 's/^0\(.\)/\1/')"
  printf '%s %s * * * cd '"'"'%s'"'"' && sh update.sh --auto %s\n' "$minute" "$hour" "$(pwd)" "$auto_marker" >>"$work/crontab"
  crontab "$work/crontab"
  echo "Automatic updates are on: every day at $at, Boardcraft is brought to the newest"
  echo "build of '$(setting BOARDCRAFT_VERSION)'. Before containers are restarted, a backup"
  echo "goes to backups/auto (the newest 7 are kept). What happens is written to update.log."
}

# --- The menu -------------------------------------------------------------------

switch_version() {
  current="$(setting BOARDCRAFT_VERSION)"
  if tags="$(curl -fsSL "$tags_url" 2>/dev/null)"; then
    releases="$(printf '%s' "$tags" | grep -o '"name": *"v[0-9][^"]*"' | sed 's/.*"v\([^"]*\)"/\1/' | head -n 5 | tr '\n' ' ')"
    if [ -n "$releases" ]; then echo "Newest releases: $releases"; fi
  fi
  echo "latest is the newest release, edge the latest build of the main branch."
  version="$(ask "Version to run" "${current:-latest}")"
  run_update
}

back_up() {
  if [ ! -f backup.sh ]; then
    echo "backup.sh is missing; choose 1 to fetch it with the update." >&2
    return 1
  fi
  sh ./backup.sh
}

restore() {
  if [ ! -f restore.sh ]; then
    echo "restore.sh is missing; choose 1 to fetch it with the update." >&2
    return 1
  fi
  # shellcheck disable=SC2012 # the names are made by backup.sh, without spaces
  ls -t backups/boardcraft-*.tar.gz backups/auto/boardcraft-*.tar.gz 2>/dev/null | head -n 9 >"$work/backups" || true
  if [ ! -s "$work/backups" ]; then
    echo "There is no backup in backups or backups/auto."
    return 0
  fi
  echo "Backups, newest first:"
  awk '{ printf "  %d) %s\n", NR, $0 }' "$work/backups"
  echo "  0) none, back to the menu"
  choice="$(ask "Backup to restore" "0")"
  case "$choice" in
    0) return 0 ;;
    [1-9])
      file="$(sed -n "${choice}p" "$work/backups")"
      if [ -n "$file" ]; then
        sh ./restore.sh "$file" <"$input"
        return
      fi
      ;;
  esac
  echo "There is no backup $choice."
}

show_status() {
  echo "Boardcraft in $(pwd), version '$(setting BOARDCRAFT_VERSION)' in .env"
  echo "Automatic updates: $(auto_state)"
  if [ -f update.log ]; then
    last="$(grep '^=== ' update.log | tail -n 1 | sed 's/^=== //')"
    if [ -n "$last" ]; then echo "Last one: $last (see update.log)"; fi
  fi
  echo
  docker compose ps --format 'table {{.Service}}\t{{.Image}}\t{{.Status}}'
}

show_logs() {
  docker compose logs --tail 100
}

# run_choice <function>: runs it in a subshell, so that an exit in it ends only
# that choice.
run_choice() {
  set +e
  (
    set -e
    "$@"
  )
  status=$?
  set -e
  if [ "$status" != 0 ]; then echo "(That did not work out; see above.)"; fi
}

menu() {
  while :; do
    echo
    echo "Boardcraft in $(pwd), version '$(setting BOARDCRAFT_VERSION)'"
    if [ -n "$(auto_lines keep 2>/dev/null)" ]; then auto_choice=off; else auto_choice=on; fi
    echo
    echo "  1) Update now"
    echo "  2) Switch to another version"
    echo "  3) Back up now"
    echo "  4) Restore a backup"
    echo "  5) Show the status"
    echo "  6) Show the logs"
    echo "  7) Switch automatic updates $auto_choice (now: $(auto_state))"
    echo "  0) Quit"
    printf 'Choose [1]: ' >&2
    if ! IFS= read -r choice <"$input"; then
      echo
      return 0
    fi
    echo
    case "${choice:-1}" in
      1) run_choice run_update ;;
      2) run_choice switch_version ;;
      3) run_choice back_up ;;
      4) run_choice restore ;;
      5) run_choice show_status ;;
      6) run_choice show_logs ;;
      7) run_choice switch_auto ;;
      0 | q | Q) return 0 ;;
      *) echo "Choose a number from the menu." ;;
    esac
  done
}

if [ "$#" -eq 0 ] && [ -n "$input" ]; then
  menu
else
  run_update
fi
