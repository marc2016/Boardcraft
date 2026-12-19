#!/bin/sh
#
# Sets up Boardcraft on a server: asks whether to install into this folder or a
# subfolder, downloads compose.yaml, update.sh, backup.sh, restore.sh and the
# settings template, creates the data folder, asks for the settings and writes
# them to .env. Run it in a terminal on the server, with Docker installed:
#
#   curl -fsSLO https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy/install.sh
#   sh install.sh
#
# It changes nothing outside the folder it installs into, and it can be run
# again to change the settings or to fetch a newer compose.yaml.

set -eu

source_url="${BOARDCRAFT_SOURCE:-https://raw.githubusercontent.com/marc2016/Boardcraft/main/deploy}"
tags_url="${BOARDCRAFT_TAGS:-https://api.github.com/repos/marc2016/Boardcraft/tags}"

# Answers come from the terminal, also when the script itself arrives on standard
# input (curl ... | sh).
if [ -t 0 ]; then
  input=/dev/stdin
elif (: </dev/tty) 2>/dev/null; then
  input=/dev/tty
elif [ -f "$0" ]; then
  input=/dev/stdin
else
  echo "Run this script in a terminal: it asks a few questions." >&2
  exit 1
fi

# ask <question> <default>: prints the answer, or the default for an empty one.
ask() {
  printf '%s [%s]: ' "$1" "$2" >&2
  IFS= read -r answer <"$input" || answer=""
  printf '%s' "${answer:-$2}"
}

# ask_secret <question>: like ask, without showing what is typed.
ask_secret() {
  printf '%s: ' "$1" >&2
  if [ "$input" != /dev/stdin ] || [ -t 0 ]; then stty -echo <"$input" 2>/dev/null || true; fi
  IFS= read -r answer <"$input" || answer=""
  if [ "$input" != /dev/stdin ] || [ -t 0 ]; then stty echo <"$input" 2>/dev/null || true; fi
  echo >&2
  printf '%s' "$answer"
}

# setting <name>: the value the name has in .env, without quotes.
setting() {
  sed -n "s/^$1=//p" .env | head -n 1 | sed "s/^'\(.*\)'\$/\1/"
}

echo "Boardcraft setup"
echo

# Where to install: this folder or a subfolder of it. A folder that holds an
# installation already is offered first, so that running the script again there
# changes that installation.
here="$(pwd)"
if [ -f compose.yaml ] || [ -f .env ]; then
  default_place=1
else
  default_place=2
fi
echo "Where should Boardcraft be installed?"
echo "  1) in this folder: $here"
echo "  2) in a subfolder of it"
place="$(ask "Choose 1 or 2" "$default_place")"
case "$place" in
  1) ;;
  2)
    folder="$(ask "Name of the subfolder" "boardcraft")"
    mkdir -p "$folder"
    cd "$folder"
    ;;
  *)
    echo "Answer 1 or 2." >&2
    exit 1
    ;;
esac
echo "Installing into $(pwd)"
echo

echo "Downloading compose.yaml"
curl -fsSL -o compose.yaml "$source_url/compose.yaml"
if curl -fsSL -o update.sh.new "$source_url/update.sh" 2>/dev/null; then
  mv update.sh.new update.sh
  chmod +x update.sh
  echo "Downloading update.sh, which updates this installation later"
else
  rm -f update.sh.new
  echo "update.sh could not be downloaded. To fetch it later, run in $(pwd):" >&2
  echo "  curl -fsSLO $source_url/update.sh" >&2
fi
for helper in backup.sh restore.sh; do
  if curl -fsSL -o "$helper.new" "$source_url/$helper" 2>/dev/null; then
    mv "$helper.new" "$helper"
    chmod +x "$helper"
  else
    rm -f "$helper.new"
    echo "$helper could not be downloaded. To fetch it later, run in $(pwd):" >&2
    echo "  curl -fsSLO $source_url/$helper" >&2
  fi
done
if [ -f backup.sh ] && [ -f restore.sh ]; then
  echo "Downloading backup.sh and restore.sh, which back up and restore the data"
fi

if [ -f .env ]; then
  echo "Keeping the existing .env; your answers below update it"
else
  echo "Downloading the settings template"
  curl -fsSL -o .env "$source_url/.env.example"
fi
chmod 600 .env

mkdir -p data files
echo "The database will keep its files in $(pwd)/data, uploaded images go to $(pwd)/files"
echo

# Before the first release there is no `latest` image, only `edge`.
default_version="$(setting BOARDCRAFT_VERSION)"
if [ "${default_version:-latest}" = latest ] \
  && tags="$(curl -fsSL "$tags_url" 2>/dev/null)" \
  && ! printf '%s' "$tags" | grep -q '"name": *"v[0-9]'; then
  default_version=edge
  echo "No release has been published yet; 'edge' is the latest build of the main branch."
fi
version="$(ask "Version to run (a release such as 1.2.3, latest, or edge)" "${default_version:-latest}")"

port="$(ask "Port on this machine" "$(setting BOARDCRAFT_PORT)")"

# Passkeys, links in emails and the cookies depend on this address.
address="$(setting BOARDCRAFT_BASE_URL)"
if [ -z "$address" ] || [ "$address" = "http://localhost:8080" ]; then
  address="http://localhost:$port"
fi
address="$(ask "Address under which browsers will reach Boardcraft, e.g. https://boards.example.com" "$address")"
case "$address" in
  http://?* | https://?*) ;;
  *)
    echo "The address must start with http:// or https://." >&2
    exit 1
    ;;
esac
address="${address%/}"

password="$(setting POSTGRES_PASSWORD)"
if [ -n "$password" ]; then
  echo "Keeping the database password that is already in .env"
else
  if [ -n "$(ls -A data 2>/dev/null)" ]; then
    echo "The data folder is not empty: enter the password this database was created with."
  fi
  password="$(ask_secret "Database password (leave empty to generate one)")"
  if [ -z "$password" ]; then
    password="$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 32)"
    echo "Generated a password; it is stored in .env"
  fi
  case "$password" in
    *"'"*)
      echo "The password must not contain a single quote (')." >&2
      exit 1
      ;;
  esac
fi

# The key that encrypts stored API keys of AI providers: made once and kept.
encryption_key="$(sed -n 's/^BOARDCRAFT_ENCRYPTION_KEY=//p' .env | head -n 1)"
if [ -z "$encryption_key" ]; then
  encryption_key="$(head -c 32 /dev/urandom | base64 | tr -d '\n')"
fi

# Rewrites the settings and leaves every other line of .env as it is. A .env
# from before the address or the encryption key was a setting gets them appended.
BC_PASSWORD="$password" BC_VERSION="$version" BC_PORT="$port" BC_ADDRESS="$address" BC_KEY="$encryption_key" awk '
  /^POSTGRES_PASSWORD=/   { print "POSTGRES_PASSWORD=\047" ENVIRON["BC_PASSWORD"] "\047"; next }
  /^BOARDCRAFT_VERSION=/  { print "BOARDCRAFT_VERSION=" ENVIRON["BC_VERSION"]; next }
  /^BOARDCRAFT_PORT=/     { print "BOARDCRAFT_PORT=" ENVIRON["BC_PORT"]; next }
  /^BOARDCRAFT_BASE_URL=/ { print "BOARDCRAFT_BASE_URL=" ENVIRON["BC_ADDRESS"]; written = 1; next }
  /^#?BOARDCRAFT_ENCRYPTION_KEY=/ { if (!key) print "BOARDCRAFT_ENCRYPTION_KEY=" ENVIRON["BC_KEY"]; key = 1; next }
  { print }
  END {
    if (!written) print "\n# The address under which browsers reach Boardcraft.\nBOARDCRAFT_BASE_URL=" ENVIRON["BC_ADDRESS"]
    if (!key) print "\n# Encrypts the stored API keys of AI providers. Keep it.\nBOARDCRAFT_ENCRYPTION_KEY=" ENVIRON["BC_KEY"]
  }
' .env >.env.new
chmod 600 .env.new
mv .env.new .env
echo
echo "Settings written to $(pwd)/.env"

if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo "Docker with the Compose plugin was not found. Install it, then run in $(pwd):"
  echo "  docker compose up -d"
  exit 0
fi

start="$(ask "Start Boardcraft now? (y/n)" "y")"
case "$start" in
  y* | Y* | j* | J*)
    if docker compose up -d; then
      echo
      echo "Boardcraft is starting on port $port. Put your reverse proxy with TLS in front of it."
      echo "Then open $address and register: the first account becomes the administrator."
      if [ -f update.sh ]; then
        echo "To update Boardcraft later, run in $(pwd):  sh update.sh"
      fi
      if [ -f backup.sh ]; then
        echo "To back up its data, run there:  sh backup.sh"
      fi
    else
      echo
      echo "Starting failed. If the images could not be pulled, the packages may still be" >&2
      echo "private: sign in with 'docker login ghcr.io' and run 'docker compose up -d' again." >&2
      exit 1
    fi
    ;;
  *)
    echo "To start it later, run in $(pwd):"
    echo "  docker compose up -d"
    ;;
esac
