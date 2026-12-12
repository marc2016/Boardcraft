# Proposal

Issue: #123

## Why

In Safari, resizing an element with its handles briefly shows text on the board as selected by the browser, which then disappears again. The board only relied on `select-none` on its surface, which Safari does not fully apply to the SVG text drawn on it, and the layers above the board (timer controls, parking lots, lock badges, reactions, cursors) had no such rule at all.

## What Changes

- The board cancels every text selection the browser begins on it (`selectstart`), except in fields where text is typed, such as the text and to-do editors.
- A press on the board removes a text selection left from before, so that it cannot flicker while the pointer moves.
- The layers drawn above the board get `select-none` too.
- An e2e test checks that a resize leaves no text selected and that the text editor can still select its text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: the board never selects text as the browser does, while moving, resizing or drawing.

## Impact

- `frontend/src/whiteboard/Canvas.tsx` and the overlay components `LockBadges`, `ParkingLots`, `ReactionChips`, `RemoteCursors`, `TimerControls`.
- `frontend/e2e/board-screen.spec.ts`.
