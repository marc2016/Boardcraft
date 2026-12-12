# Proposal

Issue: #126

## Why

A pinch on a MacBook trackpad does not zoom the board in Safari. Chrome and Firefox send such a pinch as a wheel event with Ctrl, which the board already turns into zooming. Safari sends it as its own gesture events (`gesturestart`, `gesturechange`, `gestureend`, with a `scale`). The board cancels these so that the page itself does not zoom, but does nothing else with them, so the pinch is swallowed.

## What Changes

- The board zooms with Safari's gesture events: at the fingers' position, by the gesture's scale relative to the zoom when the pinch began, within the usual limits.
- On touch screens (Safari on an iPad) the gesture events come along with the fingers' pointers, which already zoom the board; there they stay cancelled and do nothing more, so the board does not zoom twice.
- Two-finger scrolling on the trackpad already moves the view in Safari, as wheel events without Ctrl; that stays.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: pinching on a trackpad zooms the board in every browser, Safari included.

## Impact

- `frontend/src/whiteboard/Canvas.tsx`
- `frontend/src/whiteboard/BoardScreen.test.tsx`
