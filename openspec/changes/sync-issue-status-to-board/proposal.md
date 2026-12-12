# Proposal

Issue: #35

## Why

The to-do list lives in GitHub Issues and its state is kept in `status:` labels, but the GitHub Projects board that shows the work has its own Status field. Nobody sets that field, so the board does not show who works on what. It should follow the issues on its own.

## What Changes

- A new workflow keeps the Status field of the project board in step with each issue: `status: open` shows as Todo, `status: in progress` as In Progress, a new `status: in review` as In Review, and a closed issue as Done.
- A new issue is added to the board when it is opened, so no issue is missing from it.
- When a pull request that says `Closes #<n>` is opened or marked ready, the issue gets `status: in review`. When such a pull request is closed without merging, the issue goes back to `status: in progress`. The merge closes the issue, which shows it as Done.
- The workflow can be started by hand to bring every issue on the board up to date once, for example right after setup.
- The workflow needs a token with access to the project and the project's address. Without them it skips with a notice instead of failing.
- AGENTS.md describes the new label and that the board follows the labels.

## Capabilities

### New Capabilities

- `issue-board`: how the state of an issue shows on the project board and when it changes on its own.

### Modified Capabilities

None.

## Impact

- New `.github/workflows/issue-status.yml` and `scripts/sync-issue-status.sh`.
- New label `status: in review`.
- One-time setup by the owner: a token with read and write access to Projects stored as the repository secret `PROJECT_TOKEN`, the board's address as the repository variable `PROJECT_URL`, and an `In Review` option in the board's Status field.
- AGENTS.md: the state table gains the review state.
