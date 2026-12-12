# Proposal

Issue: #44

## Why

Deleting on the board works with the Delete key, the bar at the selection or its menu. Throwing something away by dragging it into a bin is quicker with a pointer or a finger, needs no keyboard, and is a small moment of fun that fits the paper-like motion the board got in #40.

## What Changes

- **A bin appears while dragging.** As soon as an editor drags one or more elements on the board, a bin slides in at the bottom right of the window. It goes away again when the drag ends.
- **It opens under the pointer.** While the pointer (or finger) is over the bin, its lid opens and it is highlighted, so it is clear that letting go there deletes.
- **Letting go over it deletes.** The dragged elements are deleted as with the Delete key: lines attached to them stay and get free ends, and "Deleted" is announced.
- **Into the bin with motion.** A sticky note crumples and falls into the bin; every other kind of element shrinks into it. Other people on the board see the elements leave as any deletion, without a bin.
- **Undo brings them back** at the place they had before the drag, in one step.
- **Reduced motion.** When reduced motion is asked for, the elements fade out instead, and the bin neither slides nor opens its lid.
- **Touch and narrow screens.** Works with a finger on phones and tablets, is at least 44 px large, and covers no island; where the toolbar lies in the corner, the bin lies above it.
- **Viewers see no bin**, as they cannot move or delete elements.

Not in this change: a bin that keeps deleted elements to restore them later, dragging elements from one board to another, and a bin for keyboard use (the Delete key stays the way for that).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: new requirements for deleting by dragging into the bin and for elements falling into it; the requirement on reduced motion gains the fade for the bin.
- `board-screen`: new requirement for where the bin is shown and that it covers no island.

## Impact

- Frontend only: `whiteboard/Canvas.tsx` (the move gesture knows when the pointer is over the bin and deletes on letting go), a new `whiteboard/Bin.tsx`, `whiteboard/motion.ts` (an exit can head towards a point and applies to every kind of element), `ElementView.tsx` and the keyframes in `index.css`.
- No server, API or data change: the deletion is the same as with the Delete key.
- Tests: unit tests for motion and the store, e2e tests in `motion.spec.ts`, `board-screen.spec.ts` and `board.touch.spec.ts`.
