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
- **Same pixels.** Firefox and WebKit run with one device pixel per CSS pixel, as Chromium does. Playwright's "Desktop Safari" has two, and the tests that read colours from screenshots then looked at the wrong spot.
- **Chromium-only tests say so.** A test that needs a DevTools session is skipped in the other browsers with a reason (`devtools()` in `e2e/fixtures.ts` does it for every such helper), rather than given a second way of working. The same goes for what Playwright's builds of the other browsers cannot do: forced darkening (a Chromium setting), passkeys in WebKit on Linux, request bodies sent as a Blob in WebKit, and backdrop blur, which Playwright's Firefox and WebKit on Linux claim but do not draw. The contrast checks of the thin glass therefore run in Chromium only; the "glass on without blur" looks still run everywhere.
- **Measure what the browser draws.** Firefox measures a group around a nested `<svg>` with a viewBox too large, so `boxOf` in `e2e/board.ts` measures such a group as the union of its parts in Firefox. Positions read from a transform are compared with `toBeCloseTo`, because Firefox and WebKit leave rounding errors of 1e-31.
- **Copied elements ride along in the HTML.** Headless Firefox drops a clipboard type of the app's own on paste, and real browsers may do so between apps. A copy on a board therefore also writes `text/html` with the elements in a `data-boardcraft-elements` attribute and the texts as paragraphs; a paste reads the own type first and the HTML second, parsed as an inert document and checked as before.
- **One CI job per browser.** A new job `Browser tests` with a matrix over `chromium`, `firefox`, `webkit` installs only its browser and runs `playwright test --project=<browser>` (Chromium also runs the touch projects). The `Frontend` job keeps lint, types, unit tests and the build. `Container images` needs the new job. The three run in parallel, so the run takes about as long as the slowest browser.
- **Real failures are fixed, not skipped.** Where a test fails because the app behaves differently, the app is fixed in this change if the fix is small, or an issue is filed and the test is skipped in that browser with a reference to the issue.

## Risks / Trade-offs

- [Flaky tests in slower engines] → CI already retries once, WebKit twice, because headless WebKit on a busy runner now and then stops running animations for a while; timing-dependent tests wait for the state instead of a time.
- [Glass in real Firefox and Safari is not checked for contrast] → It needs real backdrop blur, which CI cannot draw; the fallback without blur is checked in all three.
- [Three times the CI minutes] → The repository is public, so minutes cost nothing; jobs run in parallel.
