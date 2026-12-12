# Tasks

## 1. Test harness

- [x] 1.1 Add `scripts/update-test.sh`: it copies `deploy/` into a temporary folder, serves the template from a local folder through `BOARDCRAFT_SOURCE=file://...`, puts a stub `docker` on `PATH` and runs `update.sh` with scripted answers. Verify that it runs the current `update.sh` unattended and passes.

## 2. Choosing the folder

- [x] 2.1 Use the current folder when it holds `compose.yaml` and `.env`, else the script's folder; read answers from `/dev/tty` when the script comes through a pipe. Verify with `scripts/update-test.sh`: run from the installation folder with the script elsewhere, run by full path from another folder, run as `sh < update.sh`, run in an empty folder (stops, nothing changed).

- [x] 2.2 `install.sh`: ask "this folder or a subfolder" (naming the full path), then the subfolder's name; default to this folder when it holds `compose.yaml` or `.env`. Verify with `scripts/update-test.sh` running `install.sh` with scripted answers: both choices, and a re-run in an installation.
- [x] 2.3 `install.sh`: warn and name the fetch command when `update.sh` cannot be downloaded. Verify with `scripts/update-test.sh` running `install.sh` with scripted answers against the local source, once with and once without `update.sh` there.

## 3. Comparing `.env` with the template

- [x] 3.1 Parse `.env.example` into records (name, required or optional, example value, description) and find new, became-required and unused settings. Verify with `scripts/update-test.sh`: a `.env` without the SMTP block, one with a commented-out setting the template requires, one with a setting the template does not know.
- [x] 3.2 Unattended mode (no terminal or `--no-questions`): list the three kinds of differences and leave `.env` as it is. Verify with `scripts/update-test.sh` run without a terminal.

## 4. Asking and writing

- [x] 4.1 Ask for each difference (secrets without echo), collect the edits, show the summary, write on yes through a temporary file after copying `.env` to `.env.previous`; quote values as `install.sh` does and refuse a single quote. Verify with `scripts/update-test.sh` under `script` (a pseudo terminal): a required value, an optional one left out, a secret, a commented-out unused setting, a declined summary that leaves `.env` unchanged.
- [x] 4.2 Roll back only `BOARDCRAFT_VERSION` when a pull fails after a version switch. Verify with `scripts/update-test.sh` and a stub `docker` whose `pull` fails.
- [x] 4.3 Update the usage comment of `update.sh` and the README section on updating (questions, `--no-questions`, `.env.previous`). Verify that `sh update.sh --help` shows the new text.

## 5. Integration

- [x] 5.1 Run `scripts/update-test.sh`, and `sh -n` plus `shellcheck` on `deploy/install.sh`, `deploy/update.sh` and the test; CI runs both; all pass.
