#!/bin/sh
#
# Prints the notes of one release from CHANGELOG.md: the lines under its heading
# "## [X.Y.Z]" up to the next "## " heading, without blank lines at either end.
# Fails when the changelog has no such section or the section is empty, so that
# CI publishes nothing for a tag without notes.
#
#   scripts/release-notes.sh 0.1.0
#   scripts/release-notes.sh v0.1.0
#   scripts/release-notes.sh --changelog other.md 0.1.0

set -eu

changelog="$(dirname "$0")/../CHANGELOG.md"
version=""
while [ $# -gt 0 ]; do
  case "$1" in
    --changelog)
      [ $# -ge 2 ] || { echo "--changelog needs a file" >&2; exit 2; }
      changelog="$2"
      shift 2
      ;;
    -*)
      echo "Unknown option: $1" >&2
      exit 2
      ;;
    *)
      version="$1"
      shift
      ;;
  esac
done

if [ -z "$version" ]; then
  echo "Usage: $0 [--changelog FILE] <version>" >&2
  exit 2
fi
version="${version#v}"

if [ ! -f "$changelog" ]; then
  echo "No changelog at $changelog" >&2
  exit 1
fi

notes="$(VERSION="$version" awk '
  /^## / {
    if (inside) exit
    heading = $0
    sub(/^## +/, "", heading)
    sub(/[ \t]+$/, "", heading)
    if (heading == "[" ENVIRON["VERSION"] "]") { inside = 1; next }
  }
  inside {
    if ($0 ~ /^[ \t]*$/) { blanks++; next }
    if (printed) for (i = 0; i < blanks; i++) print ""
    blanks = 0
    printed = 1
    print
  }
' "$changelog")"

if [ -z "$notes" ]; then
  echo "$changelog has no notes for $version: add a section \"## [$version]\" with text." >&2
  exit 1
fi
printf '%s\n' "$notes"
