# Proposal

Issue: #32

## Why

Every task is an OpenSpec change that belongs to an issue (see `AGENTS.md`), but the link only goes one way and nothing checks it. The proposal names its issue because the OpenSpec config asks for it, yet the issue does not point to the change, an issue filed by hand in the browser gets neither a status nor an area label, and a change without an issue or a pull request that forgets `Closes #<n>` goes unnoticed until someone looks.

## What Changes

- Issue forms for tasks and bugs. They set `status: open`, ask for the area, and have an optional field for the OpenSpec change. Blank issues stay possible for agents, which file issues through the API.
- The issue points to its change: when a change is proposed, the comment on the issue links the change folder on its branch; when the pull request is merged, `Closes #<n>` links the archived change.
- A new CI workflow, `OpenSpec`, checks that every active change names at least one existing issue as `Issue: #<n>` in its proposal, and that a pull request names every issue of the changes it archives with `Closes #<n>`.
- A small script runs the same checks locally.
- `AGENTS.md` describes the convention in one place, including how to read the link in both directions.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `delivery-pipeline`: adds requirements that CI ties every OpenSpec change to an issue and checks that a pull request closes the issues of the changes it archives.

## Impact

- New: `.github/ISSUE_TEMPLATE/` (task form, bug form, config), `.github/workflows/openspec.yml`, `scripts/check-openspec-issues.sh`.
- Changed: `AGENTS.md`, `openspec/config.yaml` (rule for the proposal stays, wording aligned with the check).
- No change to the web app, the server or the container images. The existing CI workflow is untouched.
- The nine changes archived before this convention have no issue; the check leaves archived changes alone except those a pull request archives.
