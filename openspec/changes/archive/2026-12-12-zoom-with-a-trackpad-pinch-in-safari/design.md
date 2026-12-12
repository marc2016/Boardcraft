# Design

## Context

`Canvas.tsx` zooms on `wheel` events with `ctrlKey` or `metaKey`, which is how Chromium and Gecko report a trackpad pinch. WebKit on macOS reports a trackpad pinch only as `GestureEvent`s; the canvas listened to them only to call `preventDefault()`, added for iOS Safari, which zooms the page despite `touch-action`.

## Decisions

- **Zoom from `gesturechange`.** At `gesturestart` the current zoom is kept; each `gesturechange` zooms to that zoom times `event.scale` at `clientX`/`clientY`, through `store.zoomAt`, which clamps and keeps the point under the fingers. `scale` is relative to the start of the gesture, so this does not drift.
- **Not on touch screens.** If fingers are down on the board (pointers of type touch), the pointer pinch already zooms; the gesture events are then only cancelled.
- **No double zoom.** While a trackpad pinch runs, a Ctrl wheel event is ignored, in case a Safari version sends both.

## Risks / Trade-offs

- jsdom and Playwright's WebKit cannot produce real trackpad gestures, so the unit test dispatches synthetic gesture events with `scale`. A check on a real Mac stays with the user.
