# Proposal

Issue: #96

## Why

Since the settings for image storage arrived (#6), the template `.env.example` has seven more optional settings: a folder and six for an S3-compatible store. `update.sh` asks one question per new setting, so an installation from before gets seven more questions, and `scripts/update-test.sh` still answered the old number. The test then waited for ever in its pseudo terminal, the CI job "Scripts" never ended, and because CI runs on main one at a time, no images were built after it.

Seven questions about a store most people do not use, after six about a mail server, is also too much for a person updating their server.

## What Changes

- When a paragraph of the template brings several new optional settings, such as those of a mail server or of S3, `update.sh` names them and asks once whether to set them up. The default is no, which adds them all as comments. A paragraph with a single new optional setting is asked about directly, as before.
- `scripts/update-test.sh` answers the new questions and checks that S3 is not asked about value by value when declined.
- Each run of `update.sh` in the test's pseudo terminal is stopped after a minute and counts as failed, and the CI job "Scripts" has a time limit of ten minutes, so a test that waits for input fails instead of blocking main.

## Capabilities

### Modified Capabilities

- `server-installation`: new optional settings that belong together are asked about with one question.
- `delivery-pipeline`: tests that wait for input fail after a time limit.

## Impact

- `deploy/update.sh`, `scripts/update-test.sh`, `.github/workflows/ci.yml`.
- No change to `.env.example`, `install.sh` or the application.
