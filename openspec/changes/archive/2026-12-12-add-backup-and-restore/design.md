# Design

## Context

The deployment in `deploy/` runs four services from `compose.yaml`: `postgres` (data in `./data`), a one-shot `files` service (busybox, gives `./files` to user 10001), `server` and `frontend`. Settings live in `.env`. `install.sh` sets it up, `update.sh` keeps it current; both are POSIX `sh`, tested by `scripts/update-test.sh` with a stub `docker`.

## Goals / Non-Goals

**Goals:** a consistent backup without downtime, a restore onto the same or a new server, both runnable from a timer, no `sudo` needed for files owned by user 10001.

**Non-Goals:** backing up an S3 bucket, incremental or remote backups (the archive is a plain file that any backup tool can copy), restoring into an older Boardcraft version, restoring single boards.

## Decisions

### One archive with a database dump, not a copy of `./data`

`pg_dump` runs inside the `postgres` container (`docker compose exec -T postgres`), with the container's own `POSTGRES_USER` and `POSTGRES_DB`. It reads one snapshot, so the dump is consistent while Boardcraft runs, and a plain SQL dump can be read by a newer PostgreSQL major version, which a copy of `./data` cannot. Options `--no-owner --no-privileges` let it go into a database with another user name.

Alternative: stop the database and tar `./data`. Rejected: downtime, and tied to the PostgreSQL major version.

### Images are read and written through the `files` service

`./files` belongs to user 10001. Instead of asking for `sudo`, both scripts use the `files` service's busybox image with another entry point: `docker compose run --rm --no-deps -T --entrypoint tar files -cf - -C /files .` streams the images out, and the restore streams them back in through `sh -c`, empties the folder first and ends with `chown -R 10001:10001 /files`. This uses the same mount as the server, also when the person changed the path in `compose.yaml`.

The dump is taken before the images. An image uploaded in between is then in the archive without a board using it, which is harmless: unused images are removed after a day.

### Archive layout

`boardcraft-YYYYMMDD-HHMMSS.tar.gz` holds `database.sql`, `files.tar` (absent with S3), `.env`, `compose.yaml` and `backup-info` (date, `BOARDCRAFT_VERSION`, whether images are included). It is written as `.partial` and renamed when complete, mode 600, because the dump and `.env` hold password hashes and secrets. Folder `backups/` is created with mode 700.

### S3 is detected from `.env`

Images are in a bucket when `.env` sets `BOARDCRAFT_FILES_DIR` to an empty value (`BOARDCRAFT_FILES_DIR=` or `=''`), as the template describes. Then `files.tar` is left out and the script says so.

### Restore replaces the whole database

Restoring a dump on top of a newer schema leaves tables that the dump does not know. The restore therefore stops `server` and `frontend`, starts `postgres` alone, drops and creates the database (`dropdb --force`, `createdb`, as `POSTGRES_USER`, which is the superuser of the official image) and feeds the dump to `psql -v ON_ERROR_STOP=1`. Then it replaces the images and runs `docker compose up -d --wait`. The server's migrations bring an older dump up to the running version; a dump from a newer version is refused by the server at start, which the README states.

`.env` in the archive is not restored; the restore says where to find it (`tar -xzOf <archive> .env` prints it). A new server gets its own password at setup, and the dump goes into whatever database that password belongs to.

### Confirmation

The restore asks once, "Replace the data of this installation with the backup? (y/n)", default no. `--yes` skips the question, for scripts. Without a terminal and without `--yes` it stops with a message and changes nothing.

### Rotation

`--keep <n>` deletes, after a successful backup, all but the newest `n` files named `boardcraft-*.tar.gz` in the target folder. Names sort by time, so `ls | sort` is enough. Other files are never touched.

### Folder discovery and distribution

Both scripts find the installation like `update.sh`: the current folder if it holds `compose.yaml` and `.env`, else the folder the script lies in. `install.sh` downloads them like `update.sh` (warning when missing). `update.sh` replaces `backup.sh` and `restore.sh` in the folder when the published ones differ, and adds them when missing, without a question: they hold no settings.

## Risks / Trade-offs

- A large `./files` makes a large archive; the archive is compressed once with gzip, images barely shrink. Acceptable for a self-hosted board.
- `dropdb --force` needs PostgreSQL 13 or newer; the compose file uses 18.
- A restore that fails halfway (e.g. a broken dump) leaves an empty or partial database. Mitigation: the archive is checked (`tar -tzf` and both entries present) before anything is stopped, `psql` stops at the first error, and the message names the command to restore again. The README recommends a fresh backup before a restore.
