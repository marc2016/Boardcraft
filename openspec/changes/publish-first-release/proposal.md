# Proposal

Issue: #2, #20

## Why

Boardcraft has never been released. Without a version tag there is no `latest` image, so the setup script falls back to `edge`, the build of whatever is on `main` today. People who run Boardcraft need a version that stays put and a short note of what it contains.

## What Changes

- A `CHANGELOG.md` at the top of the repository with one section per release, starting with `0.1.0`, which sums up what Boardcraft can do today.
- A script `scripts/release-notes.sh <version>` prints the section of one version from the changelog and fails when there is none, with a test next to it.
- On a version tag, CI fails early when the changelog has no section for that version, so no images are published for a tag without notes.
- On a version tag, after both images are published, CI creates the GitHub release with the notes from the changelog and how to pull the images. A tag with a pre-release suffix becomes a pre-release.
- The README describes the release steps (changelog section, tag, what CI does) and loses the sentence that no release exists once `v0.1.0` is tagged.
- The repository gets the MIT License (#20) as `LICENSE`; the README and the website say so.
- Tagging `v0.1.0` itself is done after the merge, with the owner's yes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `delivery-pipeline`: a version tag also needs a changelog section and produces a GitHub release.

## Impact

- New `CHANGELOG.md`, `scripts/release-notes.sh` and `scripts/release-notes.test.sh`.
- `.github/workflows/ci.yml`: the Scripts job checks and tests the new script and, on a tag, the changelog; a new job `release` after `images` that needs `contents: write`.
- README: status note and the section on releasing.
- New `LICENSE`; a line in the footer of the website.
- Related, done by the owner outside this change: public packages (#21).
