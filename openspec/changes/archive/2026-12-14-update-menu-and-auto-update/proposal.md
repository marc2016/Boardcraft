# A menu and automatic updates in update.sh

Issue: #292

## Why

`update.sh` does one thing: it updates. Backing up, restoring, looking at the state
of the containers or their logs needs commands one has to remember, typed on a phone
over SSH. Each run also uses the `update.sh` that lies in the folder, which may be
older than the one published, and keeping a server current needs someone to log in
and run it.

## What Changes

- Run in a terminal without arguments, `update.sh` shows a menu: update now, switch to
  another version, back up now, restore a backup, show the status, show the logs, and
  switch automatic updates on or off. Enter chooses "update now", so the old habit
  `sh update.sh` + Enter still updates. After each choice the menu comes back; `0` or
  the end of the input leaves it.
- With any argument, or without a terminal, it runs as before, without a menu.
  `--update` updates directly in a terminal without showing the menu.
- Before anything else the script fetches the published `update.sh`. When it differs
  from the one in the installation folder, it replaces that one and starts the new one
  in its place, so every run uses the newest script.
- Automatic updates: the menu adds a line to the crontab of the user that runs
  `update.sh --auto` every night at a time the person chooses (04:00 unless they name
  another), or removes it. `--auto` asks nothing, writes its output to `update.log`
  in the installation folder, and makes a backup into `backups/auto` (keeping the
  newest 7) before it restarts containers whose images changed. When nothing changed
  it makes no backup.
- `.env` is still never changed without a question: in `--auto` it only names the
  settings to look at, as the unattended update does today.

## Capabilities

### Modified Capabilities

- `server-installation`: a menu, self-update and automatic updates in `update.sh`.

## Impact

- `deploy/update.sh`, `scripts/update-test.sh` (a stub `crontab`, the menu answers),
  README section "Updating", CHANGELOG.
