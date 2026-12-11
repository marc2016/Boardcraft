#!/bin/sh
#
# Updates a Boardcraft that was set up with install.sh or by hand: fetches the
# current compose.yaml, pulls the images of the version set in .env and restarts
# the containers that changed. Run it in the folder that holds compose.yaml and
# .env:
#
#   sh update.sh                 update to the newest build of the version in .env
#   sh update.sh 1.2.3           switch to another version (a release, latest or edge)
#   sh update.sh --keep-compose  leave compose.yaml as it is, e.g. if you changed it
#
# It asks nothing, so it can run from a timer. The database in ./data and your
# settings in .env are kept; the server brings the database up to date when it
# starts. The compose.yaml it replaces is kept as compose.yaml.previous.

set -eu

source_url="${BOARDCRAFT_SOURCE:-https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy}"

keep_compose=no
version=""
for argument in "$@"; do
  case "$argument" in
    --keep-compose) keep_compose=yes ;;
    -h | --help)
      sed -n '3,15p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    -*)
      echo "Unknown option: $argument" >&2
      exit 1
      ;;
    *) version="$argument" ;;
  esac
done

cd "$(dirname "$0")"
if [ ! -f compose.yaml ] || [ ! -f .env ]; then
  echo "compose.yaml and .env were not found in $(pwd)." >&2
  echo "Put this script into the folder Boardcraft was installed into." >&2
  exit 1
fi
if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo "Docker with the Compose plugin was not found." >&2
  exit 1
fi

# setting <name>: the value the name has in .env, without quotes.
setting() {
  sed -n "s/^$1=//p" .env | head -n 1 | sed "s/^'\(.*\)'\$/\1/"
}

switched=no
if [ -n "$version" ]; then
  version="${version#v}"
  cp -p .env .env.previous
  switched=yes
  if grep -q '^BOARDCRAFT_VERSION=' .env; then
    BC_VERSION="$version" awk '
      /^BOARDCRAFT_VERSION=/ { print "BOARDCRAFT_VERSION=" ENVIRON["BC_VERSION"]; next }
      { print }
    ' .env >.env.new
  else
    { cat .env; printf '\nBOARDCRAFT_VERSION=%s\n' "$version"; } >.env.new
  fi
  chmod 600 .env.new
  mv .env.new .env
fi
version="$(setting BOARDCRAFT_VERSION)"
echo "Updating Boardcraft in $(pwd) to the newest build of '${version:-latest}'"

if [ "$keep_compose" = no ]; then
  if curl -fsSL -o compose.yaml.new "$source_url/compose.yaml"; then
    if cmp -s compose.yaml compose.yaml.new; then
      rm compose.yaml.new
      echo "compose.yaml is current"
    else
      cp compose.yaml compose.yaml.previous
      mv compose.yaml.new compose.yaml
      echo "compose.yaml was replaced; the one before is kept as compose.yaml.previous"
    fi
  else
    rm -f compose.yaml.new
    echo "compose.yaml could not be downloaded; going on with the one that is here." >&2
  fi

  # Settings that exist by now and are not in .env yet. They all have defaults.
  if template="$(curl -fsSL "$source_url/.env.example" 2>/dev/null)"; then
    missing=""
    for name in $(printf '%s\n' "$template" | sed -n 's/^#\{0,1\}\([A-Z][A-Z0-9_]*\)=.*/\1/p' | sort -u); do
      grep -q "^#\{0,1\}$name=" .env || missing="$missing $name"
    done
    if [ -n "$missing" ]; then
      echo "Settings you can add to .env (see $source_url/.env.example):"
      for name in $missing; do echo "  $name"; done
    fi
  fi
fi

if ! docker compose config --quiet; then
  echo "compose.yaml and .env do not fit together; nothing was changed in the running containers." >&2
  exit 1
fi

if ! docker compose pull; then
  echo >&2
  echo "The images could not be pulled; the running containers were left as they are." >&2
  if [ "$switched" = yes ]; then
    mv .env.previous .env
    echo "The version in .env is the one from before again." >&2
  fi
  if [ "${version:-latest}" = latest ]; then
    echo "Before the first release there is no 'latest' image: run  sh update.sh edge" >&2
  fi
  echo "If the packages are private, sign in first with 'docker login ghcr.io'." >&2
  exit 1
fi

rm -f .env.previous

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
