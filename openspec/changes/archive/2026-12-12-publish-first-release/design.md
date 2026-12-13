# Design

## Context

CI already publishes both images on a tag `vX.Y.Z` with the tags `X.Y.Z`, `X.Y` and `latest`, and the server reports the version from the tag. What is missing is a written record of what a release contains and a GitHub release that people can find and subscribe to.

## Goals / Non-Goals

**Goals:** a release is one tag push; its notes are written by people in the repository and reviewed in a pull request; no images go out for a tag without notes.

**Non-Goals:** automatic version numbers or commit-based changelogs; signing images; a release branch.

## Decisions

### The changelog is the source of the notes

`CHANGELOG.md` follows the shape of Keep a Changelog: a heading `## [X.Y.Z]` per release, newest first, and an `## [Unreleased]` section at the top for what is merged but not yet released. Releasing means renaming `Unreleased` to the new version in a pull request, then tagging the merge. The notes are reviewed like code, and the GitHub release shows the same text.

Alternatives: GitHub's generated notes list every pull request title; for the first release that is over a hundred lines that say little to someone running Boardcraft. They may be added later.

The heading carries no date: the date is the one of the tag and of the GitHub release, so it cannot be wrong.

### `scripts/release-notes.sh`

`release-notes.sh [--changelog FILE] <version>` accepts `0.1.0` or `v0.1.0`, prints the lines between `## [0.1.0]` and the next `## ` heading without blank lines at either end, and exits 1 with a message when the section is missing or empty. POSIX sh and awk, like the other scripts, checked by `shellcheck` and tested by `scripts/release-notes.test.sh` against sample changelogs.

### Where CI checks and releases

- The Scripts job runs the test of the script on every change, and on a tag it runs the script for that tag, so a missing section fails the run before any image is pushed: the `images` job needs `scripts` as well. On `main` this adds the Scripts job to what must pass before `edge` is published, which it should have been anyway.
- A new job `release` runs only on a tag, needs `images`, and has `contents: write` and nothing else. It writes the notes plus a short block with the two `docker pull` lines to a file and calls `gh release create <tag> --verify-tag --title "Boardcraft X.Y.Z" --notes-file …`, with `--prerelease` when the tag holds a `-`. If the release exists already (a re-run), it updates the notes instead.

## Risks / Trade-offs

- A tag pushed before the changelog section is merged fails CI and publishes nothing; the fix is to delete the tag, merge the section and tag again. The README says so.
- A tag is public at once and images with `latest` follow within minutes; it is pushed only on the owner's explicit yes.
