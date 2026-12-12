# Proposal

Issue: #4

## Why

A Boardcraft server keeps everything in two places: the PostgreSQL database in `./data` and the uploaded images in `./files`. The README only says to "back up both together". Copying `./data` while the database runs gives a copy that may not start, the files in `./files` belong to user 10001, and there is no way to put a backup back. Whoever runs Boardcraft needs one command that makes a consistent backup, one that restores it, and instructions for both.

## What Changes

- New script `deploy/backup.sh`, run in the installation folder like `update.sh`. It writes one archive `backups/boardcraft-<date>-<time>.tar.gz` that holds a dump of the database (made with `pg_dump` inside the running database container, so the copy is consistent without stopping anything), the uploaded images from `./files`, and `.env` and `compose.yaml` for reference. The archive is readable only by its owner.
- Options: `--to <folder>` for another place, `--keep <n>` to delete all but the newest `n` backups there (for a nightly timer). Without a terminal it asks nothing.
- When images are kept in an S3 bucket instead of `./files`, the backup holds the database only and says that the bucket is backed up on its own.
- New script `deploy/restore.sh <archive>`. It shows what the archive holds (date, version), asks for a yes (or takes `--yes`), stops the server and the frontend, replaces the database with the dump and the contents of `./files` with the images from the archive, gives the images to user 10001, and starts everything again. Without a terminal and without `--yes` it refuses. `.env` is never changed by a restore.
- `install.sh` puts `backup.sh` and `restore.sh` next to `update.sh`; `update.sh` fetches them when they are missing or changed.
- README: a section "Backup and restore" with the commands, a nightly timer, moving to a new server, and the rule that a backup goes back into the same or a newer version of Boardcraft.
- Tests in `scripts/backup-test.sh` with a stub `docker`, run in CI next to `update-test.sh`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `server-installation`: adds backing up and restoring an installation, and the setup and update scripts put the two new scripts into the installation folder.

## Impact

- `deploy/backup.sh`, `deploy/restore.sh` (new), `deploy/install.sh`, `deploy/update.sh`, `deploy/compose.yaml` (comment only).
- `scripts/backup-test.sh` (new), `scripts/update-test.sh`, `.github/workflows/ci.yml` (Scripts job).
- `README.md`.
- No change to the server, the frontend or the database schema.
