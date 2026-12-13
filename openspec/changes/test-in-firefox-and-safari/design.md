## Context

`frontend/playwright.config.ts` has a desktop project `chromium` and four touch projects (phones and tablets) on Chromium devices. The touch tests drive touch and pen input through DevTools sessions (`e2e/touch.ts`), and a few desktop tests use DevTools for forced `:active`, `prefers-reduced-transparency` and touch events. CI runs everything in the `Frontend` job, which takes about eight minutes, six of them for the browser tests.

## Goals / Non-Goals

**Goals:**

- Every desktop end-to-end test runs in Firefox and WebKit as well as Chromium.
- CI does not get much slower.

**Non-Goals:**

- Touch tests in WebKit. Playwright's WebKit has no way to send touch or pen input with pressure and several pointers; that stays with the real-device checks of #86.
- Branded Chrome, Edge or the real Safari app. Playwright's WebKit build is close to Safari but not the same; it is the best CI can do on Linux.

## Decisions

- **Two more projects, same tests.** `firefox` (Desktop Firefox) and `webkit` (Desktop Safari) at the same 1440 × 900 viewport as `chromium`, ignoring `*.touch.spec.ts`. One set of tests, so a new test runs everywhere without extra work.
- **Chromium-only tests say so.** A test that needs a DevTools session is skipped in the other browsers with `test.skip(browserName !== 'chromium', '<reason>')`, rather than given a second way of working. A reason names what is missing.
- **One CI job per browser.** A new job `Browser tests` with a matrix over `chromium`, `firefox`, `webkit` installs only its browser and runs `playwright test --project=<browser>` (Chromium also runs the touch projects). The `Frontend` job keeps lint, types, unit tests and the build. `Container images` needs the new job. The three run in parallel, so the run takes about as long as the slowest browser.
- **Real failures are fixed, not skipped.** Where a test fails because the app behaves differently, the app is fixed in this change if the fix is small, or an issue is filed and the test is skipped in that browser with a reference to the issue.

## Risks / Trade-offs

- [Flaky tests in slower engines] → CI already retries once; timing-dependent tests are made to wait for the state instead of a time.
- [Three times the CI minutes] → The repository is public, so minutes cost nothing; jobs run in parallel.
