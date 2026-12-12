# Proposal

Issue: #68

(#23, "Warn when web app and server versions differ", was closed as a duplicate of #68; this change covers it.)

## Why

The web app is a single-page app that people often leave open for days, on a board or on the overview. After an operator updates Boardcraft, those browsers keep running the old code. Nothing tells the person that a new version exists, so they work with an outdated client until they happen to reload. That client may also no longer fit the updated server. The entry page is already revalidated, so a reload is enough to get the new version. What is missing is a signal and a button.

## What Changes

- The web app knows which build it is: its version and commit are built into it, from the same build arguments the server image already gets (`APP_VERSION`, `GIT_COMMIT`).
- The frontend image delivers a small file `/version.json` with that same version and commit. Like every file with a dot in its name, browsers must revalidate it, so it always describes the build that is deployed now.
- The running web app checks that file now and then: after a few minutes, when the tab becomes visible again and when the live connection of a board comes back after a break. When the deployed build differs from its own, it shows a notice that an update is available.
- The notice has a button **Reload now**. It loads the new version by reloading the page at the same address. On a board, the button waits until the person's last changes have reached the server, so nothing is lost. The notice can be closed. It comes back only when a newer build is detected again, and the web app never reloads on its own.
- From #23: the web app also compares its own version with the one the server reports at `/api/info`. If they differ even though the deployed web app is current, it shows both versions where the version is shown today (the sign-in page and the settings page) and marks the difference. A browser cannot fix this by reloading, so it only shows the warning and offers no button.
- Development builds (version `0.0.0-dev`) skip the update check, so that the Vite dev server shows no notice after every rebuild.

## Capabilities

### New Capabilities

- `client-updates`: how a running web app finds out that a newer build is deployed, how it tells the person and how it loads the new build safely.

### Modified Capabilities

- `platform-runtime`: _Version is shown in the web app_ also shows the web app's own version and marks a difference from the server's version. A new requirement says the frontend part reports its build at `/version.json`, which must be revalidated.
- `delivery-pipeline`: _Image traceability_ says that the web app inside the frontend image reports the image's version and commit, as the server does today.

## Impact

- **Frontend**: build-time constants for version and commit (`vite.config.ts`), a small Vite plugin that writes `dist/version.json`, an update checker (timer, `visibilitychange`, board reconnect), an update notice component shown in the shell and on the board screen, and the version display on the sign-in page and the settings page. The board's sync layer must report whether changes are still pending.
- **Frontend image**: `frontend/Dockerfile` takes the build arguments `APP_VERSION` and `GIT_COMMIT`. The nginx rules stay as they are; `/version.json` already falls under the no-cache rule.
- **CI**: `.github/workflows/ci.yml` passes `APP_VERSION` and `GIT_COMMIT` to the three frontend image builds. `scripts/smoke-test.sh` checks `/version.json`.
- **Server**: no change; `/api/info` already reports the version and commit.
- **No new dependencies**, and no service worker. The app has none, and introducing one only for this would add caching behaviour that the current setup deliberately avoids.
