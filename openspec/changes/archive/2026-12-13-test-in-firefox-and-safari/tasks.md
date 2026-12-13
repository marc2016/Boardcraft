## 1. Projects

- [x] 1.1 Add the projects `firefox` and `webkit` to `frontend/playwright.config.ts`
- [x] 1.2 Skip tests that need a DevTools session outside Chromium, with the reason

## 2. CI

- [x] 2.1 Move the browser tests into a job `Browser tests` with one run per browser
- [x] 2.2 Let `Container images` wait for it

## 3. Failures

- [x] 3.1 Run all tests in Firefox and WebKit and sort the failures into test problems and app problems
- [x] 3.2 Fix the app problems that are small; file the rest as issues and skip those tests with a reference
- [x] 3.3 Run the tests twice in each browser to find flaky ones
