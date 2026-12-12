# Tasks

## 1. Device projects and touch helpers

- [x] 1.1 Add `phone`, `phone-landscape`, `tablet` and `tablet-landscape` projects (Chromium, `hasTouch`, `isMobile`) to `frontend/playwright.config.ts`, running the `*.touch.spec.ts` files that the desktop project skips; verify `npx playwright test --list` shows the new projects and the existing suite still passes on `chromium`
- [x] 1.2 Add `frontend/e2e/touch.ts` with `tap`, `doubleTap`, `longPress`, `swipe`, `fingers` and a two-finger `pinch` (CDP `Input.dispatchTouchEvent`); verify with a smoke spec that a tap selects a note and a pinch changes the zoom level on `phone`
- [x] 1.3 Make the e2e job in CI run the device projects (it runs `npm run test:e2e`, which takes every project); verify the workflow run lists them

## 2. Gestures on the canvas

- [x] 2.1 Make two fingers pan and zoom in every tool and over elements, dropping a started pen stroke, shape or arrow without an undo step; verify with unit tests in `BoardScreen.test.tsx` and the e2e "pinch over an element" and "second finger while drawing" scenarios
- [x] 2.2 Detect a double tap in `Canvas.tsx` (same element, 300 ms, 24 px) and start editing; ignore a browser `dblclick` that follows a touch tap; verify with unit tests for fast and slow taps and an e2e double tap on `phone`
- [x] 2.3 Use a 22 px reach for handles, line ends and docking markers for touch pointers; verify a unit test that a finger 18 px from a corner handle resizes and an e2e resize on `tablet`

## 3. Selecting several elements by finger

- [x] 3.1 Add `multiSelect` to the store, honour it like Shift in `startSelecting`, and turn it off when the selection is cleared; verify with `store.test.ts` and `BoardScreen.test.tsx` tests for adding, taking out and ending
- [x] 3.2 Open a board menu with "Select all" and "Select several" on a long press on the empty board (editors only), cancelled by moving; verify unit tests for editor, viewer and moved finger, and an e2e "select all by finger" on `phone`
- [x] 3.3 Update the README, which lists mouse and key actions, with their finger equivalents; verify the text names double tap, long press, two fingers and "Select several"

## 4. Bar at the selection and touch targets

- [x] 4.1 Add `useCoarsePointer()` and show "Select several" (toggle, `aria-pressed`) and "Edit text" in `SelectionBar.tsx` on coarse pointers only; verify unit tests with the media query mocked both ways
- [x] 4.2 Size island buttons, toolbar tools, flyout items, bar buttons and menu items to at least 44 × 44 px on coarse pointers; verify an e2e spec on `phone` and `tablet` that measures every button on the board screen
- [x] 4.3 Check every control with a hover-only hint or action and give it a visible label, icon or state; verify the e2e "markers without hover" scenario on `tablet`

## 5. On-screen keyboard

- [x] 5.1 Add `useVisualViewport()` and fit the board screen to the visible part of the window; add `interactive-widget=resizes-visual` to the viewport meta; verify an e2e spec on `phone` that shrinks the viewport while editing and checks no island lies below it
- [x] 5.2 Pan the edited element and its caret into the free area when the visual viewport shrinks or the text grows, and keep the view when it grows again; verify unit tests for `panIntoView` and the e2e "note near the bottom" scenario

## 6. Keeping the browser out of the board

- [x] 6.1 Set `overscroll-behavior: none` while the board screen is mounted, prevent `gesturestart`/`gesturechange` on the surface, and give the rest of the app `touch-action: manipulation`; verify unit tests that the styles are set and removed with the board screen, and an e2e check that a pinch on the board leaves `visualViewport.scale` at 1 while the settings page keeps user scaling

## 7. Layouts in portrait and landscape

- [x] 7.1 Check the board screen on a landscape phone and keep the view centre when the window turns; verify e2e on `phone-landscape` that islands stay inside the window and do not overlap, and a unit test for the kept centre
- [x] 7.2 Fit the boards overview to phones in both orientations with 44 px controls; verify e2e on `phone` and `phone-landscape` that the page has no horizontal scroll and the tile menu opens by tap
- [x] 7.3 Fit the settings page to phones and keep a focused field above the keyboard; verify e2e on `phone` for no horizontal scroll and a visible focused password field after shrinking the viewport
- [x] 7.4 Show accounts as cards in `AdminPage.tsx` where the table does not fit with the same details and actions; verify `AdminPage.test.tsx` for the card view and an e2e on `phone` for no horizontal scroll

## 8. Integration

- [x] 8.1 Run the whole e2e suite on all projects and `npm run lint`, `npm run test`; verify all pass
- [x] 8.2 Moved to #86: try the board on a real iPhone or iPad (Safari) and an Android phone (Chrome): pinch, double tap, long press, select several, editing with the keyboard, both orientations; note the result in the pull request

## Workflow follow-up

- Open the pull request with `Closes #38`, archive the change after review, and verify `scripts/check-openspec-issues.sh` passes.
