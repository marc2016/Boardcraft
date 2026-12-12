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
`HANDLE_REACH` and marker reach become functions of the pointer type: 22 px for touch, current values otherwise. When the selection is small on screen and handles would overlap, the nearest handle wins, and a press inside the element but outside every handle reach moves it.

### 6. On-screen keyboard via `visualViewport`
A hook `useVisualViewport()` publishes the visible rectangle (height and offset) as CSS variables `--vv-height` and `--vv-top` on the board screen. Islands are placed against these instead of `100dvh`. While `store.editing` is set, a `resize` of the visual viewport calls `store.panIntoView(box, free)`, which pans just enough for the edited box (and the caret line reported by `TextEditor`) to lie inside the free area with a margin. The board itself does not resize, so the view does not jump when the keyboard closes. `interactive-widget=resizes-visual` in the viewport meta makes Chrome on Android behave like iOS here.
*Alternative:* `interactive-widget=resizes-content`. Rejected: the canvas would resize and re-layout on every keyboard open and close.

### 7. Keeping the browser out
- The board screen sets `overscroll-behavior: none` on `html` and `body` while mounted (no pull-to-refresh, no rubber band, no back swipe in Chrome).
- Safari ignores `touch-action` for page zoom in some cases; the board listens for `gesturestart`/`gesturechange` on the surface and calls `preventDefault`.
- Islands and the rest of the app use `touch-action: manipulation`, which removes double-tap zoom but keeps pinch zoom.
- The viewport meta keeps user scaling allowed; disabling it would break zoom on all other pages and is an accessibility failure.

### 8. Layouts
- Board screen: the existing narrow rules gain a `max-height: 440px` (landscape phone) variant: the toolbar docks to the left or right edge and the history island joins the board island at the top. Orientation change keeps the view centre (a new `store.resizeKeepingCentre`).
- Overview: the tile grid uses `repeat(auto-fill, minmax(…))`, which gives one column in portrait and more in landscape; touch targets via the coarse hook.
- Administration: below the `sm` breakpoint (640 px) the table becomes a list of cards rendered from the same row data and actions; the wide table with `overflow-x-auto` stays above it.
- Settings: one column, fields `min-h-11` on coarse pointers; focused fields call `scrollIntoView({ block: 'nearest' })` after the visual viewport resizes.

### 9. Playwright on emulated devices
Two more projects in `playwright.config.ts`: `phone` (`devices['Pixel 7']`) and `tablet` (`devices['Galaxy Tab S4']` or `iPad Pro 11` with `browserName: 'chromium'`), both `hasTouch` and `isMobile`. Landscape runs as `phone-landscape` and `tablet-landscape` with `devices[...].landscape` where one exists, or swapped viewport. Desktop-only specs are tagged and skipped there; new touch specs run only there. Helpers in `e2e/touch.ts`: `tap`, `doubleTap`, `longPress`, `drag` with `page.touchscreen` and, for two fingers, CDP `Input.dispatchTouchEvent`. The keyboard is emulated by shrinking the viewport during edit tests, since Chromium emulation does not open one.

## Risks / Trade-offs

- [The double-tap window delays nothing but may misfire when two quick taps hit two neighbouring small elements] → require the same element and 24 px.
- [CDP touch events exist only in Chromium] → acceptable while devices run in Chromium; #3 must give the WebKit run its own pinch helper or skip pinch there.
- [Device projects double or triple e2e time in CI] → run the touch and layout specs on the devices, not the whole suite; shard if the job passes 10 minutes.
- [Emulated keyboard is only a smaller viewport] → also check on a real iPhone and Android phone before archiving (task 8.2).
- [`gesturestart` is non-standard] → feature-detect; it is only a guard on top of `touch-action`.

## Migration Plan

Frontend only, shipped with the next release. No data or settings migrate. Rolling back means reverting the frontend.
