# Proposal

Issue: #107

## Why

Dragging a colour, a shape, an emoji or an icon out of a toolbar flyout places the element and then switches back to the select tool, which closes the flyout. Whoever wants several sticky notes or icons in a row has to open the flyout again for each one.

## What Changes

- An element dragged out of a flyout (sticky-note colours, shapes, the picker of emoji and icons) leaves its tool chosen, so the flyout stays open and the next element can be dragged out at once.
- The flyout closes only when its tool is pressed again (as since #106), another tool is chosen (by button, menu or key), or Escape is pressed.
- The element dragged out is not selected, so that no selection bar appears over the board while the tool is still in use.
- A click or tap on the board with the tool still places one element and switches back to select, as today; only dragging out keeps the flyout.
- The same applies with touch: dragging with a finger out of a flyout keeps it open, and pressing the tool again closes it.

## Capabilities

### New Capabilities

### Modified Capabilities
- `board-screen`: the toolbar's "after placing an element" rule makes an exception for elements dragged out of a flyout, and the flyout requirement says how long a flyout stays open (the picker no longer closes after a drag).

## Impact

- Frontend only: `frontend/src/whiteboard/actions.ts` (the place functions switch back to select; they get a way to keep the tool), `Toolbar.tsx`, `emojiSource.tsx` and `iconSource.tsx` (the drop handlers of the flyouts).
- Tests: unit tests of the place functions, e2e in `board-screen.spec.ts`, `emoji.spec.ts`, `icons.spec.ts` and a touch case in `board.touch.spec.ts`.
- No server, data or API change.
