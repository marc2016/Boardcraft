# Proposal

Issue: #34

## Why

`deploy/update.sh` keeps `compose.yaml` and the images current, but it leaves `.env` to the person: it only prints the names of settings that are missing, and says nothing about settings that became required or are no longer used. Whoever updates a server has to compare `.env` with `.env.example` by hand, and a forgotten required setting only shows when the containers fail to start.

## What Changes

- `install.sh` asks whether to install into the current folder or into a subfolder (name offered: `boardcraft`), instead of a single question for a folder name.
- `install.sh` keeps asking for the settings and putting `update.sh` into the installation folder; if that download fails it now warns instead of going on silently.
- `update.sh` works on the folder it is run in when that folder holds `compose.yaml` and `.env`, also when the script lies elsewhere or comes through `curl ... | sh`; otherwise on its own folder as today.
- When `update.sh` runs in a terminal, it compares `.env` with the current `.env.example` and asks about each difference:
  - a setting that is new: it shows the description from the template and asks for a value, offering the template's value; an optional one can be left out;
  - a setting that is only commented out in `.env` but is required now: it asks for a value;
  - a setting in `.env` that the template no longer knows: it asks whether to comment it out, and keeps it by default.
- Values of passwords and secrets are typed without being shown.
- Before writing, it shows every change it will make to `.env` and writes only after a yes. The `.env` from before is kept as `.env.previous`. Existing values are never changed without being asked.
- Without a terminal (from a timer), or with the new option `--no-questions`, it asks nothing and only lists the differences, as today.
- If pulling the images fails after a version switch, only the version in `.env` is set back; settings the person confirmed in the same run stay.

## Capabilities

### New Capabilities

- `server-installation`: how a server is set up and kept up to date from the published images with the scripts in `deploy/`, and how its settings in `.env` are handled.

### Modified Capabilities

None.

## Impact

- `deploy/update.sh`: the comparison and the questions; the rollback of a version switch.
- `README.md`: the sections on setup and updating.
- `scripts/update-test.sh` (new) and a CI job that runs it with `shellcheck`.
- `deploy/install.sh`: the question where to install, and a warning when `update.sh` cannot be downloaded.
- No change to the images, `compose.yaml` or `.env.example`.
