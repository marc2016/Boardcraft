# Design

## Context

Issues are the to-do list, OpenSpec changes hold the plan (`AGENTS.md`). `openspec/config.yaml` already has a proposal rule that asks for `Issue: #<n>` in the first lines, so agents write it; nothing else uses or checks it. Issues are filed by agents through `gh api` and by people in the browser. CI is one workflow, `ci.yml`, that builds and publishes images; it is long and runs only on `push` and `pull_request` with the default activity types.

## Goals / Non-Goals

**Goals:**
- One link format that both people and scripts can read: `Issue: #<n>` in the proposal, `Closes #<n>` in the pull request.
- A fast check that fails early and says which change is wrong.
- Issues filed in the browser get the same labels agents set.

**Non-Goals:**
- No bot that writes to issues (labels, comments, assignees) from CI. Agents already do that by the rules in `AGENTS.md`; a bot would need write permissions and would duplicate the comment.
- No check that the issue is labelled `status: in progress` or assigned; that is the agents' job and would make the check depend on people.
- No back-filling of issues for the nine changes archived before this.

## Decisions

**A separate workflow, `openspec.yml`.** It must also run when a pull request description is edited (`pull_request` type `edited`). Adding that type to `ci.yml` would rebuild everything on every edit of the description. A small workflow with only `contents: read` and `issues: read` runs in seconds.

**A shell script, `scripts/check-openspec-issues.sh`, holds the logic.** The workflow only calls it, so the same check runs locally. It uses `git`, `grep` and `gh api`, which are on the GitHub runners and in the cloud sessions; no Node or Java setup is needed. Alternative: a JavaScript action with `actions/github-script`; rejected because it cannot be run locally as easily.

**What counts as the issue line.** A line `Issue: #<n>` among the first ten lines of `proposal.md`. Several issues per change are allowed by `AGENTS.md`; they are written as `Issue: #12, #13`. All listed numbers are checked and all must be closed by the pull request.

**Which archived changes are checked.** Only those the pull request adds under `openspec/changes/archive/`, found with `git diff --name-only --diff-filter=A <base>...HEAD`. That needs the history of both sides, so the workflow checks out with `fetch-depth: 0`. On a plain push only active changes are checked, which keeps the nine old archived changes out without an allow-list.

**Closing keywords.** GitHub closes issues for `close(s|d)`, `fix(es|ed)` and `resolve(s|d)`, case-insensitive. The check accepts the same words so that it agrees with what GitHub will do.

**Does the issue exist?** `gh api repos/{repo}/issues/<n>`; a response with `pull_request` means the number is a pull request. Without a token (locally, offline) the script skips this part and says so, so the format check still works.

**Issue forms.** `.github/ISSUE_TEMPLATE/task.yml` and `bug.yml` set `status: open` (and `bug`), ask for the area as a dropdown and offer an optional "OpenSpec change" field. Forms cannot set a label from a dropdown, so the person still adds the area label; the dropdown answer makes the choice visible. `config.yml` keeps blank issues enabled so that API-filed issues and odd cases still work.

## Risks / Trade-offs

- [Rate limits on `gh api` in CI] → One request per issue number, a handful per run; well within the token's limit.
- [A pull request from a fork has a read-only token] → Reading issues of a public repository works with it.
- [Description edits trigger a run per edit] → The workflow is cheap and has a concurrency group per pull request that cancels older runs.
- [An agent writes the issue line further down] → The check fails with a message that says where the line belongs.
