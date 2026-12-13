# Fix the WebKit browser tests

Issue: #239

## Why

The job `Browser tests (webkit)` is red on `main` even with two retries: pages crash while a menu opens or an image is exported, and a test of the glide after undo fails. Open pull requests wait on it. Most of it turned out to be two faults of the app, which only Safari's engine showed.

## What Changes

- A pressed button no longer fades its darker look in and out: it turns darker at once. A `filter` that changes over time on a button inside a surface with a backdrop filter (the glass look) crashed the web process of Playwright's WebKit, about one time in eight when a menu or dialog opened. Without the transition, two crashes were left in about 1,500 WebKit test runs, which the retries of CI cover.
- A glide on the board (undo, redo, changes by others) moves on at most 40 ms of its way between two frames. A page that was held up while it drew the change, as a slow device or a busy runner, showed the glide already nearly over: a jump instead of a glide.
- The test of the glide after undo reads the note and the arrow in one sampler per frame, and the test of the hover tilt waits until scale and rotation have both come to rest.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: an eased change still shows when frames come late.

## Impact

- `frontend/src/index.css`: `pressable` no longer transitions `filter`.
- `frontend/src/whiteboard/motion.ts`: `MAX_FRAME_STEP_MS`, late frames hold the glide back.
- `frontend/e2e/motion.spec.ts`: the two flaky tests.
