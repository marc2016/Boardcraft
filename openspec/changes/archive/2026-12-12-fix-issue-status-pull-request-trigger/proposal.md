# Proposal

Issue: #49

## Why

Every run of the `Issue status` workflow for a pull request fails at startup with "GitHub restricts `pull_request_target` on public repositories by default". So no pull request ever moves its issues to In Review, or back to In Progress when it is closed without merging.

## What Changes

- The workflow listens to `pull_request` instead of `pull_request_target`. For pull requests from branches of this repository, which is how both people work, the workflow token may still write issue labels and the secret `PROJECT_TOKEN` is available.
- Pull requests from forks get a read-only token and no secrets under `pull_request`; for them the labels and the board are left alone, and the run says so instead of failing.
- AGENTS.md notes that this only works for branches of this repository.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The `issue-board` requirements stay as they are; only the trigger that carries them out changes.

## Impact

`.github/workflows/issue-status.yml`, `scripts/sync-issue-status.sh` (fork case), AGENTS.md.
