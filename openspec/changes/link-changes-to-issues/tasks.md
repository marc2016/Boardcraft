# Tasks

## 1. Check

- [ ] 1.1 Write `scripts/check-openspec-issues.sh` that checks the `Issue:` line of every active change, the issues of the changes added to the archive since a base ref, and the closing keywords in a description; verify it passes on this branch and fails on a scratch change without an issue line
- [ ] 1.2 Add `.github/workflows/openspec.yml` that runs the script on push and on pull requests (including `edited`), with `fetch-depth: 0` and read-only permissions; verify the workflow parses (`actionlint` or a YAML parse) and runs green on the pull request

## 2. Issues

- [ ] 2.1 Add the task and bug issue forms and `config.yml` under `.github/ISSUE_TEMPLATE/`; verify the YAML parses and the labels they set exist in the repository

## 3. Documentation

- [ ] 3.1 Describe the convention in `AGENTS.md`: the issue line, the multi-issue form, the comment that links the change folder, `Closes #<n>`, the forms and the check, and how to run the script locally; verify every command in it runs as written
- [ ] 3.2 Align the proposal rule in `openspec/config.yaml` with the check (first ten lines, several issues comma-separated); verify `openspec instructions proposal --json` shows the rule

## Workflow follow-up

- Archive the change in the same pull request, which says `Closes #32`.
