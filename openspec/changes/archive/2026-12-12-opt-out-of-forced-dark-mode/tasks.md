## 1. Opt out of forced darkening

- [x] 1.1 Set `<meta name="color-scheme" content="only light">` in `frontend/index.html` and `color-scheme: only light` on `:root` in `frontend/src/index.css`
- [x] 1.2 Update the e2e test *stays light when the system prefers dark* to expect `only light`

## 2. Test

- [x] 2.1 Add an e2e test in `frontend/e2e/appearance.spec.ts` that runs Chromium with forced dark mode and checks in the pixels that the board's floating bars and the selection bar stay light before, while and after a note is selected
- [x] 2.2 Run lint, type check, unit tests and the appearance e2e tests
