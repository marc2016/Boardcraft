# Tasks

## 1. Update script

- [x] 1.1 In `deploy/update.sh`, number the paragraphs of the template and, for a paragraph with several new optional settings, name them and ask once whether to set them up (default no, which adds them as comments); verify with `shellcheck -s sh` and by reading the questions of a run in a terminal

## 2. Test and CI

- [x] 2.1 Answer the new questions in `scripts/update-test.sh` and check that a declined S3 group asks no values and is added as comments; verify that `scripts/update-test.sh` passes
- [x] 2.2 Stop each run in the test's pseudo terminal after a minute and fail the test for it; verify with a copy of the test that types too few answers, which fails after about a minute instead of hanging
- [x] 2.3 Give the CI job "Scripts" `timeout-minutes: 10`; verify by reading the workflow
