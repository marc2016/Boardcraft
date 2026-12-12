# Tasks

## 1. Trigger

- [x] 1.1 Replace `pull_request_target` by `pull_request` in `.github/workflows/issue-status.yml` and drop the base-branch checkout; verify with `actionlint`
- [x] 1.2 Skip the pull-request job with a notice for pull requests from forks; verify by reading the job condition and with actionlint
- [x] 1.3 Note the limitation in AGENTS.md; verify by reading the section on the project board
