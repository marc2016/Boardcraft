# Proposal

Issue: #79

## Why

Agents name their branches after their session, such as `claude/project-thread-unf5mj`. In the list of branches and in pull requests nobody can tell which task such a branch belongs to. The branch should carry the issue it works on.

## What Changes

- AGENTS.md asks for one branch per issue, named `<n>-<issue title in kebab case>`, for example `6-images-on-a-board`, made from the latest `main`.
- AGENTS.md asks for commit messages that are a short English summary ending in `(#<n>)`, as the history already does.
- If the environment of an agent prescribes another branch name, the agent asks the person before deviating, instead of silently using the session name.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This changes only the working rules in AGENTS.md; no behaviour of Boardcraft or of its workflows changes.

## Impact

AGENTS.md only.
