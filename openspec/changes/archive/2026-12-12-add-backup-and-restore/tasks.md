# Tasks

## 1. Backup

- [x] 1.1 Add `deploy/backup.sh`: find the installation folder, dump the database through `docker compose exec`, stream `./files` through the `files` service, write the archive with `backup-info`, `.env` and `compose.yaml` as `.partial` and rename it, mode 600. Verify with `scripts/backup-test.sh` (stub `docker`): archive holds the four entries, mode 600, nothing left as `.partial`.
- [x] 1.2 S3 detection: with `BOARDCRAFT_FILES_DIR=` empty, leave out `files.tar` and say so. Verify with `scripts/backup-test.sh`.
- [x] 1.3 Options `--to`, `--keep <n>`, `--help`; a failed dump removes the partial archive and exits non-zero. Verify with `scripts/backup-test.sh`.

## 2. Restore

- [x] 2.1 Add `deploy/restore.sh <archive>`: check the archive, show its info, ask (default no) or take `--yes`, refuse without a terminal. Verify with `scripts/backup-test.sh`: declined and unattended runs call no `docker compose stop`.
- [x] 2.2 Stop `server` and `frontend`, recreate the database, feed the dump to `psql`, replace and chown the images, start everything. Verify with `scripts/backup-test.sh`: the stub receives the dump and the images in that order, `.env` unchanged.

## 3. Distribution

- [x] 3.1 `install.sh` downloads `backup.sh` and `restore.sh`; `update.sh` adds or replaces them when they differ. Verify with `scripts/update-test.sh`.

## 4. Docs and CI

- [x] 4.1 README section "Backup and restore" (commands, timer, moving servers, versions), comment in `deploy/compose.yaml`. Verify by reading.
- [x] 4.2 Run `scripts/backup-test.sh` and shellcheck on the new scripts in the Scripts job of CI. Verify locally with `shellcheck -s sh` and both test scripts.
- [x] 4.3 Real check with Docker: a compose with the real `postgres` and `files` services, back up, change data, restore, data is back. Verify by hand here.
