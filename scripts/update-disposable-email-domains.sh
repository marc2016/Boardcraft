#!/usr/bin/env bash
# Refreshes the bundled list of disposable email domains from its source.
# Running servers fetch the same list daily; this keeps the fallback in the jar current.
set -euo pipefail

source_url="https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf"
target="$(dirname "$0")/../backend/src/main/resources/disposable-email-domains.txt"

list="$(curl -fsSL "$source_url")"
count="$(grep -c . <<<"$list")"
if [ "$count" -lt 1000 ]; then
  echo "The list has only $count entries; keeping the bundled one." >&2
  exit 1
fi
{
  echo "# Disposable email domains that Boardcraft refuses for new addresses."
  echo "# Source: https://github.com/disposable-email-domains/disposable-email-domains (CC0 1.0)."
  echo "# Refresh with scripts/update-disposable-email-domains.sh; a running server also fetches it daily."
  printf '%s\n' "$list"
} >"$target"
echo "Wrote $count domains to $target."
