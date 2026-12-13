# Browser tests against the real server

Issue: #5

## Why

The end-to-end tests run the web app in a real browser but answer every request from a mock (`e2e/fixtures.ts`, `e2e/boardServer.ts`). When the mock and the server drift apart, the tests stay green while the product breaks. The smoke test checks the containers with curl only and never runs the web app.

## What Changes

- New Playwright tests in `frontend/e2e-real/` with their own config, run against a real instance: register two accounts, create a board in the web app, add a sticky note, reload and find it stored, join through an invite link and see a change of the other person live.
- `scripts/smoke-test.sh --browser` runs them against the containers it starts; `npm run test:e2e:real` against any instance named by `BOARDCRAFT_REAL_URL`.
- CI runs the smoke test with `--browser` in the container job, before any image is published.

## Capabilities

### New Capabilities

### Modified Capabilities

- `delivery-pipeline`: the composed product is also checked in a real browser.

## Impact

`frontend/e2e-real/`, `frontend/playwright.real.config.ts`, `frontend/package.json`, `frontend/tsconfig.e2e.json`, `scripts/smoke-test.sh`, `.github/workflows/ci.yml`, README.
