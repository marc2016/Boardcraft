# Tasks

## 1. Test harness

- [ ] 1.1 Add `scripts/update-test.sh`: it copies `deploy/` into a temporary folder, serves the template from a local folder through `BOARDCRAFT_SOURCE=file://...`, puts a stub `docker` on `PATH` and runs `update.sh` with scripted answers. Verify that it runs the current `update.sh` unattended and passes.

## 2. Comparing `.env` with the template

- [ ] 2.1 Parse `.env.example` into records (name, required or optional, example value, description) and find new, became-required and unused settings. Verify with `scripts/update-test.sh`: a `.env` without the SMTP block, one with a commented-out setting the template requires, one with a setting the template does not know.
- [ ] 2.2 Unattended mode (no terminal or `--no-questions`): list the three kinds of differences and leave `.env` as it is. Verify with `scripts/update-test.sh` run without a terminal.

## 3. Asking and writing

- [ ] 3.1 Ask for each difference (secrets without echo), collect the edits, show the summary, write on yes through a temporary file after copying `.env` to `.env.previous`; quote values as `install.sh` does and refuse a single quote. Verify with `scripts/update-test.sh` under `script` (a pseudo terminal): a required value, an optional one left out, a secret, a commented-out unused setting, a declined summary that leaves `.env` unchanged.
- [ ] 3.2 Roll back only `BOARDCRAFT_VERSION` when a pull fails after a version switch. Verify with `scripts/update-test.sh` and a stub `docker` whose `pull` fails.
- [ ] 3.3 Update the usage comment of `update.sh` and the README section on updating (questions, `--no-questions`, `.env.previous`). Verify that `sh update.sh --help` shows the new text.

## 4. Integration

- [ ] 4.1 Run `scripts/update-test.sh`, and `sh -n` plus `shellcheck` (if available) on `deploy/update.sh`; all pass.
