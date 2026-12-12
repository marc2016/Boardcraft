# Tasks

## 1. Changelog and notes script

- [x] 1.1 Write `CHANGELOG.md` with an empty `Unreleased` section and the section `0.1.0` that sums up what Boardcraft does today; verify by reading it rendered on the branch
- [x] 1.2 Write `scripts/release-notes.sh` (version with or without `v`, `--changelog FILE`, fails on a missing or empty section) and `scripts/release-notes.test.sh` with sample changelogs; verify with `shellcheck` and by running the test

## 2. CI

- [x] 2.1 In the Scripts job, shellcheck and run the new test, and on a tag run the script for the tag; make `images` need `scripts`; verify with `actionlint`
- [x] 2.2 Add the job `release` (tag only, needs `images`, `contents: write`) that writes the notes with the pull commands and creates the release with `gh release create --verify-tag`, as pre-release for tags with `-`, or edits the notes when it exists; verify with `actionlint` and by running its shell step locally against a stub `gh`

## 3. Documentation

- [x] 3.1 Update the README: status note, the section on releasing (changelog first, then tag, what CI does, what to do when a tag fails); verify by reading the rendered file

- [x] 3.2 Add `LICENSE` with the MIT License (#20), a licence section in the README and a line on the website; verify by reading them

## 4. Release (after the merge, on the owner's yes)

- [x] 4.1 Tag the merge commit `v0.1.0` and push the tag; verify that CI passes, that the images `0.1.0`, `0.1` and `latest` exist and that the GitHub release shows the notes
