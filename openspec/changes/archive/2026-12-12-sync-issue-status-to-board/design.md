# Design

## Context

Issue state is kept in labels (`status: open`, `status: in progress`) that agents set as AGENTS.md describes. The board is a GitHub Projects (v2) board, which belongs to the user account, not to the repository. Its Status field is a single-select field. Projects can only be written through the GraphQL API, and the `GITHUB_TOKEN` of a workflow has no access to a user's project.

## Goals / Non-Goals

**Goals:**
- Labels stay the single source of truth; the board only mirrors them.
- Works for issues opened by hand, by issue forms and by agents alike.

**Non-Goals:**
- Changing labels from the board (moving a card does not change the issue).
- Other board fields such as iteration, priority or size.

## Decisions

### Labels lead, the board follows
The script derives the status from the issue alone (closed, then labels) and writes it to the board. A single rule in one place, idempotent, so running it twice or out of order does no harm. Alternative: separate rules per event that set a fixed status. Rejected, because events can arrive out of order and a rule per event drifts from the labels.

### A `status: in review` label instead of looking up open pull requests
The review state becomes a label like the others, set by the pull-request part of the workflow. The issue list and the board then say the same thing, and the status rule stays a lookup of labels. Alternative: ask GitHub on every update whether an open pull request closes the issue. Rejected as slower and invisible in the issue list.

### One workflow, one script
`.github/workflows/issue-status.yml` reacts to `issues` (opened, closed, reopened, labeled, unlabeled), `pull_request_target` (opened, reopened, edited, ready_for_review, converted_to_draft, closed) and `workflow_dispatch`. It runs `scripts/sync-issue-status.sh` with `gh`. `pull_request_target` is used so the label change also works for pull requests from forks; the workflow never checks out the pull request's code, only the default branch, so no untrusted code runs with the token.

Label changes that the workflow makes with `GITHUB_TOKEN` do not start other workflow runs. The pull-request job therefore updates the board itself right after it changes the labels, instead of relying on the `labeled` event.

### Token and board address as repository settings
- Secret `PROJECT_TOKEN`: a fine-grained token of the board's owner with read and write access to Projects (or a classic token with the `project` scope), plus read access to the repository's issues.
- Variable `PROJECT_URL`: the address of the board, such as `https://github.com/users/marc2016/projects/1`. The script reads owner kind, owner and number from it.
Labels are changed with the workflow's own `GITHUB_TOKEN` (`issues: write`), so the personal token is used only for the board.

### Status options matched by name
The script looks up the Status field and its options by name, ignoring case and spaces: Todo, In Progress, In Review, Done. A missing option fails the run and names it, so a renamed column is noticed at once.

## Risks / Trade-offs

- [The token expires] → The run fails with an authentication error on the next issue change; the owner renews the secret. The manual run brings the board up to date afterwards.
- [Someone moves a card by hand] → The next change of that issue sets it back to what the labels say. That is intended: labels lead.
- [Many issues at once in the manual run] → Each issue needs a few API calls; for the few dozen issues here that is well within limits.

## Migration Plan

1. Merge; create the label `status: in review`.
2. The owner adds the In Review option to the board, creates the token and sets `PROJECT_TOKEN` and `PROJECT_URL`.
3. Start the workflow by hand once to put all issues on the board.
Rollback: delete the workflow; the board keeps its last state.
