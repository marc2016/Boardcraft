# Tasks

## 1. Status script

- [ ] 1.1 Write `scripts/sync-issue-status.sh` that takes issue numbers (or `--all`), derives the status from state and labels, adds a missing issue to the board and sets its Status option by name; verify with `shellcheck` and a dry run (`DRY_RUN=1`) against real issues that prints the status per issue
- [ ] 1.2 Make the script end with a notice and exit 0 when `PROJECT_TOKEN` or `PROJECT_URL` is missing, and fail naming the option when a Status option is missing; verify by running it without the variables and with a made-up option name

## 2. Workflow

- [ ] 2.1 Add `.github/workflows/issue-status.yml` with the `issues`, `pull_request_target` and `workflow_dispatch` triggers, least permissions (`issues: write`, `contents: read`, `pull-requests: read`) and no checkout of pull request code; verify with `actionlint`
- [ ] 2.2 In the pull-request job, read `Closes/Fixes/Resolves #<n>` from the description, swap the `status:` labels (in review on open, in progress on close without merge, skip drafts) and then run the script for those issues; verify the parsing with a small test of sample descriptions
- [ ] 2.3 Create the label `status: in review` in the repository; verify it is listed by `gh api repos/marc2016/boardcraft/labels`

## 3. Documentation

- [ ] 3.1 Update the state table and rules in AGENTS.md with the review state, the board and the one-time setup (token, variable, In Review option, manual run); verify by reading the rendered file
