## 1. update.sh

- [x] 1.1 Self-update: fetch `update.sh`, replace the folder's copy, restart the new one
- [x] 1.2 Wrap the update in a function that runs in a subshell; `--update` option
- [x] 1.3 Menu: update, switch version, back up, restore, status, logs, automatic updates, quit
- [x] 1.4 Automatic updates on and off through the crontab, with a time
- [x] 1.5 `--auto`: log to `update.log`, backup into `backups/auto` only when images changed

## 2. Tests and documentation

- [x] 2.1 `scripts/update-test.sh`: menu, self-update, crontab stub, `--auto` with and without new images
- [x] 2.2 README "Updating" and CHANGELOG
