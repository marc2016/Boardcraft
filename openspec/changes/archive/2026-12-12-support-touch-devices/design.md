# Design

## Context

See proposal.md for why. What exists today:

- `Canvas.tsx` handles mouse, pen and touch through pointer events on a surface with `touch-action: none`. It tracks fingers in `touches`; a second finger cancels the running gesture and starts a pinch that pans and zooms. A finger held still for `LONG_PRESS` (500 ms) on an element opens the selection menu (`startLongPress`). Hover markers are suppressed for `pointerType === 'touch'`; the selected element shows its markers instead.
- Double click to edit is a React `onDoubleClick`. Whether a browser synthesises `dblclick` from two taps on a `touch-action: none` surface differs between engines, so it cannot be relied on.
- Shift adds to the selection in `startSelecting`; Ctrl+A, Escape and the space bar live in `keys.ts` and `Canvas.tsx`.
- `HANDLE_REACH` is 9 px and marker reach is `MARKER_REACH`, both tuned for a mouse. Island buttons are `size-9` (36 px). `ShapePalette` already switches to `size-11` with `useMediaQuery('(pointer: coarse)')`.
- `index.html` has `width=device-width, initial-scale=1.0`; there is no handling of `visualViewport`.
- Playwright runs one project, Desktop Chrome at 1440 × 900; helpers in `e2e/board.ts` use `page.mouse`.

## Goals / Non-Goals

**Goals:**
- One input path: touch reuses the pointer gestures that exist and adds only what a finger lacks (second button, modifier keys, hover, double click).
- Size and layout rules keyed to `(pointer: coarse)` and to the window size, not to user-agent sniffing.

**Non-Goals:**
- Stylus specifics such as pressure, palm rejection or Pencil double tap (#39).
- Firefox and WebKit runs (#3); the device projects use Chromium.
- A separate mobile UI or app; the same screens adapt.

## Decisions

### 1. Coarse pointer as the switch for touch affordances
A small hook `useCoarsePointer()` (from the existing `useMediaQuery`) drives the 44 px sizes and the touch-only buttons in the bar at the selection. Behaviour inside the canvas (double tap, reach of handles, long press on the empty board) is keyed to `event.pointerType === 'touch'` per gesture instead, so a laptop with a touch screen gets finger behaviour for fingers and mouse behaviour for the mouse.
*Alternative:* a "touch mode" toggle in settings. Rejected: people would have to find it first, and hybrid devices switch input constantly.

### 2. Own double-tap detection
`onPointerUp` of a touch `click`/`none`/`move` gesture that did not start moving records `{ id, time, at }`. A second tap on the same box element within 300 ms and 24 px starts editing, the same code path as `onDoubleClick`. `onDoubleClick` ignores events that follow a touch tap within 500 ms, so a browser that also fires `dblclick` does not start editing twice.
*Alternative:* rely on `dblclick`. Rejected, see Context.

### 3. Select-several as store state
`store.multiSelect: boolean` with `setMultiSelect`. `startSelecting` treats `event.shiftKey || store.multiSelect` alike. Clearing the selection (empty tap, Escape, tool change) turns it off. It lives in the store, not in Canvas state, because the bar at the selection and the empty-board menu both change it and tests can read it.
*Alternative:* a two-finger tap adds to the selection. Rejected: two fingers already mean pinch, and the gesture is not discoverable.

### 4. Empty-board long press reuses the menu
`startLongPress` also starts for a touch marquee gesture that has not moved. When it fires, the marquee is dropped and `store.openMenu(client, 'board')` opens `SelectionMenu` in a second mode with "Select all" and "Select several". Moving more than `DRAG_THRESHOLD` before 500 ms cancels it and the frame is drawn as today. Right click on the empty board keeps clearing the selection only, as the existing spec says.

### 5. Larger reach for fingers
`HANDLE_REACH` and marker reach become functions of the pointer type: 22 px for touch, current values otherwise. The nearest handle wins, and a docking marker wins over a handle when it is nearer. A resize keeps the offset between the pointer and the handle it pressed, so a finger that misses a handle by 18 px does not make it jump; this holds for the mouse too.

### 6. On-screen keyboard via `visualViewport`
A hook `useVisualViewport()` reports the visible rectangle (offset and height). While it is smaller than the window, the board screen (`fixed`) takes exactly that rectangle, so the islands at the bottom sit above the keyboard. The view is anchored at its top left corner, so the elements do not move when the screen shrinks or grows back. On a coarse pointer, while `store.editing` is set, `panIntoView` (in `actions.ts`) pans just enough for the edited element to lie between the top islands and the bottom islands; an element taller than that shows its lower end, where the caret of growing text is. The settings page uses `useFocusedFieldInView()`, which scrolls the focused field into view when the visual viewport changes. `interactive-widget=resizes-visual` in the viewport meta makes Chrome on Android behave like iOS here.
*Alternative:* `interactive-widget=resizes-content`. Rejected: the canvas would resize and re-layout on every keyboard open and close.

### 7. Keeping the browser out
- The board screen sets `overscroll-behavior: none` on `html` and `body` while mounted (no pull-to-refresh, no rubber band, no back swipe in Chrome).
- Safari ignores `touch-action` for page zoom in some cases; the board listens for `gesturestart`/`gesturechange` on the surface and calls `preventDefault`.
- Islands and the rest of the app use `touch-action: manipulation`, which removes double-tap zoom but keeps pinch zoom.
- The viewport meta keeps user scaling allowed; disabling it would break zoom on all other pages and is an accessibility failure.

### 8. Layouts
- Board screen: the existing rules already keep the islands apart on a phone in landscape (863 × 360) once the history island moves to the top, which the e2e layout tests on `phone-landscape` confirm, so no extra breakpoint was needed. A window resize, such as turning the device, pans the view by half the change, so the centre stays.
- Overview: the tile grid uses `repeat(auto-fill, minmax(…))`, which gives one column in portrait and more in landscape; touch targets via the coarse hook.
- Administration: the table needs 44 rem. A `ResizeObserver` on its container switches to a list of cards, rendered from the same rows and the same actions, whenever the container is narrower, which is the case on phones in both orientations (the sidebar takes room in landscape). A fixed breakpoint would have missed the landscape phone.
- Settings: one column, fields `min-h-11` on coarse pointers; focused fields call `scrollIntoView({ block: 'nearest' })` after the visual viewport resizes.

### 9. Playwright on emulated devices
Four more projects in `playwright.config.ts`: `phone` (`Pixel 7`), `phone-landscape`, `tablet` (`Galaxy Tab S4`) and `tablet-landscape`, all Chromium with `hasTouch` and `isMobile`. They run the files named `*.touch.spec.ts`, which the desktop project skips. Helpers in `e2e/touch.ts` send touches through CDP `Input.dispatchTouchEvent`: `tap`, `doubleTap`, `longPress`, `swipe`, `pinch` and `fingers` for gestures built by hand. Checks for sideways scrolling compare with the device width, because a mobile browser widens its layout viewport to fit content that is too wide. The keyboard is emulated by shrinking the viewport during edit tests, since Chromium emulation does not open one.

## Risks / Trade-offs

- [The double-tap window delays nothing but may misfire when two quick taps hit two neighbouring small elements] → require the same element and 24 px.
- [CDP touch events exist only in Chromium] → acceptable while devices run in Chromium; #3 must give the WebKit run its own pinch helper or skip pinch there.
- [Device projects double or triple e2e time in CI] → run the touch and layout specs on the devices, not the whole suite; shard if the job passes 10 minutes.
- [Emulated keyboard is only a smaller viewport] → also check on a real iPhone and Android phone before archiving (task 8.2).
- [`gesturestart` is non-standard] → feature-detect; it is only a guard on top of `touch-action`.

## Migration Plan

Frontend only, shipped with the next release. No data or settings migrate. Rolling back means reverting the frontend.
