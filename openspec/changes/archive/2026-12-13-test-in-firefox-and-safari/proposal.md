# Test in Firefox and Safari

Issue: #3

## Why

The browser tests run only in Chromium. Many people open Boardcraft in Safari, on a Mac, an iPad or an iPhone, and some in Firefox. A difference between the engines, such as a gesture Safari sends differently, a style it draws otherwise or an API it lacks, is only found when someone runs into it.

## What Changes

- The end-to-end tests of `frontend/e2e` run in three browsers: Chromium, Firefox and WebKit, the engine of Safari. Each runs every desktop test.
- CI runs the three browsers as parallel jobs, so that the run takes about as long as today. The images are published only when all three pass.
- Tests that use what only Chromium offers (DevTools sessions for touch input, forced pseudo states, emulated media features) run in Chromium only and say why. The touch tests on phones and tablets stay in Chromium.
- Real differences the new browsers find are fixed in the app, or filed as issues when the fix is larger. One was found: elements copied on a board could not be pasted in Firefox, because it dropped the clipboard type of the app's own; the elements now also travel in the HTML version.
- Tests that hit what Playwright's Firefox or WebKit build cannot do (DevTools, forced darkening, passkeys, backdrop blur, Blob request bodies) are skipped there with the reason.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `delivery-pipeline`: the browser tests run in Chromium, Firefox and WebKit.

## Impact

- `frontend/playwright.config.ts`: projects `firefox` and `webkit`.
- `.github/workflows/ci.yml`: a job `Browser tests` with one run per browser; `Container images` waits for it.
- Tests in `frontend/e2e` that need Chromium are skipped in the other browsers.
- `frontend/src/whiteboard/clipboard.ts`: copied elements also in `text/html`.
