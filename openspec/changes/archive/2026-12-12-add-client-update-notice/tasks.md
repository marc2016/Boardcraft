# Tasks

## 1. The web app knows its build

- [x] 1.1 In `frontend/vite.config.ts`, read `BOARDCRAFT_VERSION` and `BOARDCRAFT_COMMIT` (defaults `0.0.0-dev` and `unknown`). Expose them as `__APP_VERSION__` and `__APP_COMMIT__` through `define`, and declare both in a `.d.ts`. Verify that `npm run typecheck` passes and that Vitest sees the defaults.
- [x] 1.2 Add an inline Vite plugin that writes `dist/version.json` (`{ "version", "commit" }`) on build and answers `/version.json` in the dev server. Verify with `BOARDCRAFT_VERSION=1.2.3 BOARDCRAFT_COMMIT=abc npm run build`, then `cat dist/version.json`.
- [x] 1.3 In `frontend/Dockerfile`, add `ARG APP_VERSION=0.0.0-dev` and `ARG GIT_COMMIT=unknown` and pass them as `BOARDCRAFT_VERSION`/`BOARDCRAFT_COMMIT` to `npm run build`. Verify with `docker build --build-arg APP_VERSION=1.2.3 …` and `curl /version.json` against the container.
- [x] 1.4 In `.github/workflows/ci.yml`, pass the same `build-args` block (`APP_VERSION`, `GIT_COMMIT`) to the three frontend image builds. Verify that the workflow file is valid (`actionlint` or a CI run on the branch).
- [x] 1.5 Extend `scripts/smoke-test.sh`: `/version.json` answers 200 with `no-cache` and contains `version` and `commit`. Verify that `scripts/smoke-test.sh` passes locally.

## 2. Update checker

- [x] 2.1 Create `frontend/src/lib/updates.ts`: a build comparison (version and commit), a checker store (`available`, `dismissed`, subscribe/snapshot), and `check()` with `fetch('/version.json', { cache: 'no-store' })` that ignores failures and malformed answers. Verify with unit tests in `updates.test.ts`: equal, different version, different commit, failed fetch, malformed JSON.
- [x] 2.2 Add the triggers: a check at start, every 10 minutes while visible, on `visibilitychange` to visible (at most once a minute), and a `checkNow()` for callers. Turn everything off for a `0.0.0-dev` build. Verify with unit tests that use fake timers and a stubbed `document.visibilityState`.
- [x] 2.3 Add dismissal: `dismiss()` hides the announced build, and a different build shows the notice again. Verify with unit tests that cover both scenarios of _Closing the notice_.
- [x] 2.4 Add reload guards: `registerGuard({ settled, subscribe, offline })` and `reload()`, which reloads at once when every guard is settled and otherwise waits for settled. `location.reload` is injected so it can be tested. Verify with unit tests: no guard, settled guard, unsettled guard that settles later, guard removed while waiting.

## 3. Update notice

- [x] 3.1 Create `frontend/src/components/UpdateNotice.tsx`: a sticky bar in the page flow, `role="status"`, the text "A new version of Boardcraft is available.", the button **Reload now** (with the states Saving… and the offline text) and a close button with an accessible name. Use `Alert`/`Button`. Verify with component tests (`UpdateNotice.test.tsx`) for all states, the live region, the accessible names and the focus.
- [x] 3.2 Render `UpdateNotice` once in `App.tsx` above `Routes`, and make sure the shell, the board screen and `AuthLayout` lay out below it without being covered. Verify with a test in `src/test/updates.test.tsx` that the notice appears on the overview, on a board and on the sign-in page, and that the focus does not move.
- [x] 3.3 On the board screen, register a guard from the board's `BoardSync` (`settled`, status `reconnecting` as offline) and call `checkNow()` when the status changes from `reconnecting` to `connected`. Expose the settled change as an event if `sync.ts` has none yet. Verify with tests in `src/test/updates.test.tsx`: reload waits for the server's echo, and reconnect triggers a check.

## 4. Showing a version mismatch with the server (#23)

- [x] 4.1 Add a shared helper or component that shows one version when web app and server agree (or the web app is a development build), and otherwise "Web app X · Server Y" with a hint that they differ. Use it in `AuthLayout.tsx` and `pages/settings/AboutSection.tsx`. Verify with tests in `src/test/updates.test.tsx` (sign-in page and settings) and `lib/updates.test.ts` for equal and different versions.

## 5. Integration

- [x] 5.1 Add an e2e test (`frontend/e2e/updates.spec.ts`) that routes `/version.json` to another build after the page has loaded, brings the tab to the foreground again, and checks that the notice appears. Pressing **Reload now** reloads the page at the same address. Verify that `npm run test:e2e -- updates` passes.
- [x] 5.2 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run format:check` and `scripts/check-openspec-issues.sh`, and verify that all pass.

## Workflow follow-up

- Open the pull request with `Closes #68` once the tasks are done. #23 is already closed as a duplicate.
- Archive the change with `openspec-archive-change` after review.
