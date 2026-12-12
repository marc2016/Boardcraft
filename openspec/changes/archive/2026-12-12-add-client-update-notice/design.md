# Design

## Context

See proposal.md for the motivation. These facts about the current setup shape the approach:

- The frontend image is built by `frontend/Dockerfile` without any build arguments; only the server image gets `APP_VERSION` and `GIT_COMMIT` from CI (`.github/workflows/ci.yml`). The web app therefore does not know which build it is.
- nginx in the frontend image (`frontend/nginx/default.conf.template`) sends `Cache-Control: no-cache` for every path whose last segment contains a dot, the entry page included, and `immutable` for `/assets/`. A reload therefore already loads the newest build.
- The server reports `{ name, version, commit }` at `GET /api/info` (`InfoController`); the sign-in page (`AuthLayout`) and the settings page (`AboutSection`) show `version` from there. A local build reports `0.0.0-dev` and commit `unknown`.
- There is no service worker.
- The board's sync layer (`whiteboard/sync.ts`) keeps every message in an outbox until the server echoes it, and already exposes `settled` (outbox and dirty set empty). It reconnects on its own with a backoff and sets the store status to `reconnecting` and back to `connected`.
- Boards (`/b/:boardId`) render outside `AppShell`, and the pages before sign-in render in `AuthLayout`. A notice that appears everywhere must therefore sit above the routes, in `App`.

## Goals / Non-Goals

**Goals:**

- One source of truth for "which build is this": the CI build arguments, used by the server and the web app alike.
- Detect a new deployment within minutes, and at once when a tab comes back, at negligible cost (one small revalidated request).
- Never lose a change on a board because of the reload.

**Non-Goals:**

- Pushing the information from the server over the board WebSocket. That only works on boards, and only once the server is updated, not the frontend.
- Forcing old clients to update, or blocking them when versions differ.
- Telling apart "newer" and "older": any different build counts as an update. A rollback is a new deployment as well, and the reload brings the browser in line with it.
- Changes to `deploy/update.sh` or the release process.

## Decisions

### The build is baked in at build time and also written to `/version.json`

`vite.config.ts` reads `BOARDCRAFT_VERSION` and `BOARDCRAFT_COMMIT` from the environment (default `0.0.0-dev` and `unknown`, the same defaults the server uses). It exposes them through `define` as `__APP_VERSION__` and `__APP_COMMIT__`, declared in a `.d.ts`. A small inline Vite plugin (`generateBundle`) writes `version.json` with the same two values into `dist/`. In development mode the Vite dev server answers `/version.json` from the same plugin (`configureServer`), so the file exists there too.

`frontend/Dockerfile` gets `ARG APP_VERSION=0.0.0-dev` and `ARG GIT_COMMIT=unknown` and passes them as these environment variables to `npm run build`. The argument names are the server's, so CI passes the same `build-args` block to all six image builds.

_Alternative:_ have nginx answer `/version.json` from environment variables at container start (`envsubst`, like the server URL). Rejected: the values would then describe the container, not the bundle inside it. Baking them into the build keeps the file and the JavaScript in step by construction.

_Alternative:_ compare the hash of `index.html` or of the main asset. Rejected: it works without build arguments, but it cannot show a version to people or compare with the server's version (#23).

### Polling `/version.json`, triggered by time, visibility and reconnect

A module `lib/updates.ts` holds the update checker: a tiny store (subscribe and snapshot, used with `useSyncExternalStore`) with the state `{ available: Build | null, dismissed: Build | null }`. It checks:

- once after start,
- every 10 minutes while `document.visibilityState === 'visible'` (the timer is paused while the tab is hidden),
- on `visibilitychange` to visible, at most once a minute,
- when the board sync reports `connected` after `reconnecting`. A dropped connection is the typical sign of a server or frontend restart during an update.

The request is `fetch('/version.json', { cache: 'no-store' })`; nginx already sends `no-cache`. A failed request or a malformed answer is ignored. Two builds are equal when version and commit are equal. If the web app's own version is `0.0.0-dev`, the checker does not start.

_Alternative:_ a service worker with its "waiting" lifecycle. Rejected: see proposal; it would add an offline cache that the deployment model does not want, and a second update path to test.

### One notice above the routes, in the page's own flow

`UpdateNotice` is rendered once in `App`, before `Routes`. It is a narrow bar fixed at the top edge. While it shows, it writes its measured height into the CSS variable `--update-notice-height` on the root element (a `ResizeObserver` keeps it current when the text wraps). The body has that much padding at the top, the shell's sticky sidebar subtracts it, and the board screen, which is `position: fixed`, starts at that offset instead of `inset-0`. So the bar covers nothing, not even a toolbar docked at the top edge. The board's islands are positioned inside the board screen and move with it. The one place that turned window coordinates into board coordinates without the surface's offset, dropping image files, now subtracts it. It is a `role="status"` live region that exists only while the notice shows, as with `Alert`: a region that was always there would be a second status on every page. It is announced without taking the focus. It holds the text, the button **Reload now** and a close button with an accessible name. It uses the existing `Alert` and `Button` components and the theme's colours, so the dark scheme and reduced motion need nothing extra.

The text is English, like the rest of the UI today. #15 will translate it together with everything else.

_Alternative:_ a toast in a corner. Rejected: on a board every corner holds controls, and a toast that disappears by itself is easy to miss, which is exactly the problem.

### Reload waits for the board to be settled

A board registers a guard with the checker while it is open. `BoardSync` gets `onSettledChange`, which calls back whenever `settled` may have changed: when a change is made and when the server's echo or refusal takes an entry out of the outbox. The board's guard is that, plus a function that returns whether its changes have reached the server (`sync.settled`) and lets the checker subscribe to changes of that state. **Reload now** calls `location.reload()` when no guard is registered or every guard is settled. Otherwise the button turns into "Saving…" (disabled), and the reload happens when the guard reports settled. If the board status is `reconnecting` meanwhile, the text says that changes are not saved yet and that the page reloads once the connection is back. That covers the "offline" scenario without a separate code path.

`location.reload()` keeps the address, so the person lands on the same board or page.

### Version mismatch with the server (#23)

`AuthLayout` and `AboutSection` already fetch `/api/info`. A shared helper compares `info.version` with `__APP_VERSION__`. When the two are equal, or the web app is a development build, the page shows one version as today. Otherwise it shows "Web app 1.2.3 · Server 1.2.4" with a short hint that the two differ. If the deployed web app is newer than the running one, the update notice covers the case. The hint therefore also covers an operator who updated only one of the two images.

Only versions are compared here, not commits. Two `edge` images from different commits would otherwise always differ during a staggered pull, which is noise for people. The commit stays visible in `/api/info` and `/version.json` for operators.

## Risks / Trade-offs

- [The frontend container is replaced a few seconds before or after the server container] → The notice shows up as soon as the new `/version.json` is delivered. Until the server is up, the reload shows the existing "server not reachable" state, which already handles this. The version hint on the settings page may show a difference for those seconds, which is true at that moment.
- [Every open tab polls] → One conditional request of under 100 bytes per tab every 10 minutes while visible; negligible next to the board's WebSocket pings every 25 seconds.
- [A board never settles, for example because the server rejects a message permanently] → The button stays at "Saving…". The close button still works, and a manual reload remains possible as today. A rejected message is already removed from the outbox (`error` handling in sync), so this should not happen in practice.
- [Images built without the build arguments (local `docker build`)] → They report `0.0.0-dev`, and the checker stays off. This is the same behaviour as the server's development version.

## Migration Plan

No data migration. The first deployment that contains this change cannot announce itself to clients that are already open: they do not have the checker yet. From the next deployment on, notices appear. Rollback means deploying the previous images; nothing persists.
