#!/bin/sh
#
# Tests scripts/release-notes.sh against sample changelogs.

set -eu

script="$(cd "$(dirname "$0")" && pwd)/release-notes.sh"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failures=0

fail() {
  echo "FAIL: $1" >&2
  failures=$((failures + 1))
}

cat >"$work/CHANGELOG.md" <<'MD'
# Changelog

## [Unreleased]

## [1.2.0]

### Added

- Something new.

- After a blank line.

## [1.1.0]
## [1.0.0]

Only line.
MD

expected="$(printf '### Added\n\n- Something new.\n\n- After a blank line.')"
if ! actual="$(sh "$script" --changelog "$work/CHANGELOG.md" 1.2.0)"; then
  fail "a section with text fails"
elif [ "$actual" != "$expected" ]; then
  fail "wrong notes for 1.2.0: $actual"
fi

if ! actual="$(sh "$script" --changelog "$work/CHANGELOG.md" v1.0.0)"; then
  fail "a version with a leading v fails"
elif [ "$actual" != "Only line." ]; then
  fail "wrong notes for v1.0.0: $actual"
fi

for missing in 1.1.0 Unreleased 2.0.0 1.2; do
  if sh "$script" --changelog "$work/CHANGELOG.md" "$missing" >/dev/null 2>"$work/err"; then
    fail "an empty or missing section passes: $missing"
  elif ! grep -q "## \[$missing\]" "$work/err"; then
    fail "the message does not name the section for $missing"
  fi
done

if sh "$script" --changelog "$work/none.md" 1.2.0 >/dev/null 2>&1; then
  fail "a missing changelog passes"
fi

if sh "$script" >/dev/null 2>&1; then
  fail "no version passes"
fi

if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed" >&2
  exit 1
fi
echo "release-notes.sh: all checks passed"
