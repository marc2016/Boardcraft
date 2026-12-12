# Design

## Context

`deploy/update.sh` is a POSIX `sh` script that runs on the server, where only `sh`, `sed`, `awk`, `curl` and Docker can be counted on. It already downloads `.env.example` to list missing settings. `install.sh` already has `ask` and `ask_secret` helpers that read from the terminal, also when the script comes in through a pipe. The template marks optional settings by commenting them out (`#NAME=value`) and describes each setting in the comment lines above it.

## Goals / Non-Goals

**Goals:**
- One run of `update.sh` brings `compose.yaml`, the images and `.env` up to date, with the person deciding every change to `.env`.
- Unattended runs behave as today.

**Non-Goals:**
- Changing values that are already set because the template's example value changed. The person's values win.
- Updating `update.sh` itself; that is a separate idea.
- Checking that values are valid (addresses, ports). Docker Compose and the server report those.

## Decisions

- **The template is the source of truth for which settings exist.** An `awk` pass turns `.env.example` into one record per setting: name, required or optional (commented out), example value, and description (the comment lines right above it, or, for a setting directly below another one, the comment block that opens its paragraph). This avoids keeping a second list of settings in the script. Alternative: a versioned list of settings in the script; rejected because it would drift from the template.
- **Three kinds of differences.** New (name nowhere in `.env`), became required (only `#NAME=` in `.env`, required in the template), unused (`NAME=` set in `.env`, name nowhere in the template). A setting that is commented out in both is not a difference.
- **Collect first, write once.** Answers are gathered into a list of planned edits; then a summary is shown and one confirmation writes them all through a temporary file and `mv`, after copying `.env` to `.env.previous`. Declining keeps `.env` untouched, so the questions come again next time. Alternative: write after each answer; rejected because an interrupted run would leave a half-edited `.env`.
- **What is written.** A new setting is appended with its description as comments, as `NAME=value`, or as `#NAME=example` when an optional one is left out (so it is not asked again). A setting that became required replaces its `#NAME=` line. An unused setting the person agrees to drop is commented out, not deleted. Values that contain anything other than letters, digits and `_ . / : @ -` are written in single quotes, as `install.sh` does for the password; a value containing a single quote is refused and asked again.
- **Which folder.** Today the script changes to its own folder. It now uses the current folder when it holds `compose.yaml` and `.env`, and falls back to the script's own folder (for a timer that calls it by full path). When the script comes through a pipe, `$0` is the shell, so only the current folder counts. Alternative: always the current folder; rejected because existing timers call `/path/to/update.sh` from elsewhere.
- **When to ask.** Questions need a terminal: standard input if it is one, else `/dev/tty` if it can be opened; otherwise, or with `--no-questions`, the script only lists the differences. A timer or cron job has neither, so it keeps working unattended.
- **Secrets.** A name containing `PASSWORD` or `SECRET` is read with echo turned off, and the summary shows `(hidden)` instead of its value.
- **Rolling back a version switch.** Today a failed pull restores the whole `.env.previous`, which would also undo settings confirmed in the same run. Instead the script remembers the version from before and rewrites only the `BOARDCRAFT_VERSION` line (or removes it if there was none).
- **`--keep-compose` still compares `.env`.** Keeping a hand-edited `compose.yaml` says nothing about the settings, so the comparison runs either way.
- **Order.** Version switch, `compose.yaml`, then `.env` questions, then `docker compose config`, pull, up. Asking before `config` lets a newly required setting be filled before Compose checks it.

## Risks / Trade-offs

- [The template's layout changes and the parser misreads descriptions] → The description is only shown, never written as a value; the names come from the same pattern the script already uses.
- [A person declines and the containers fail because a required setting is missing] → `docker compose config` stops the update before any container changes, as today, and the message points at `.env`.
- [`stty` is unavailable] → Reading still works, only the secret is visible; the same fallback as in `install.sh`.

## Migration Plan

Servers fetch the new `update.sh` once by hand (the README already says how), or get it with the next `install.sh` run. Nothing else changes on the server.
