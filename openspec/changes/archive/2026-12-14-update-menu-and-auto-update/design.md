# Design

## When the menu shows

The menu needs a person to choose. It shows only when the script runs with a terminal
and without arguments. Every option and argument (a version, `--keep-compose`,
`--no-questions`, `--update`, `--auto`) keeps the direct behaviour of today, so
existing crontab lines, `curl ... | sh` with arguments and scripts keep working. The
default choice is "Update now": `sh update.sh` + Enter does what `sh update.sh` did.

Each choice runs in a subshell with `set -e`, so an `exit 1` inside the update (failed
pull, containers not healthy) ends that choice and returns to the menu instead of
ending the script. End of input leaves the menu instead of choosing the default again.

## Self-update

Right after finding the installation folder, before the temporary folder is made (an
`exec` does not run the EXIT trap), the script downloads `update.sh` from the source.

- If the folder's `update.sh` is missing or differs, it is replaced (mode 755).
- If the running script is a file and differs from the downloaded one, the script
  starts `sh update.sh` from the folder with the same arguments via `exec`.
  `BOARDCRAFT_SELF_UPDATED=1` keeps the new one from doing it again.
- Through a pipe (`curl ... | sh`) the running script already is the published one;
  the folder's copy is only brought up to date.
- When the download fails, it says so and goes on with the script it has.

## Automatic updates

A timer has to exist outside the script. The user's crontab is on almost every host
with Docker, needs no root, and is what the README already shows for `backup.sh`.
systemd timers need root or lingering user units; the script names the command for
people without `crontab` instead.

The line carries a marker with the folder, so that several installations on one host
each have their own line and the menu can find and remove it:

    0 4 * * * cd '/srv/boardcraft' && sh update.sh --auto # boardcraft auto-update /srv/boardcraft

A folder with a single quote is refused. The time is asked as `HH:MM`.

`--auto` behaves like `--no-questions` and in addition:

- writes its output to `update.log` in the folder (trimmed to its last 2000 lines
  first), with the date of each run, so that cron sends no mail and the log does not
  grow without end;
- notes the image ids of `docker compose config --images` before and after the pull.
  If one changed, or `compose.yaml` was replaced, it runs `backup.sh --to backups/auto
  --keep 7` before `docker compose up`. A failed backup stops the run before any
  container is restarted. `backups/auto` keeps the automatic backups apart, so that
  `--keep` never deletes backups the person made.

Automatic updates follow the version in `.env`: with `latest` they bring each new
release, with a fixed version only new builds of it.

## Menu texts

The script and its messages stay English, like the other scripts in `deploy/`; the
interface translations of the app do not cover them.
