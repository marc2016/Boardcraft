# Proposal: Animated sticky notes

Issue: #40

## Why

A sticky note on the board appears, moves and disappears from one frame to the next (`ElementView.tsx` draws it at its new place at once). That feels digital rather than like paper, and when somebody else moves a note it simply jumps, which makes the changes of others hard to follow. The islands and buttons already move with springs and honour reduced motion; the board itself does not. The bin for deleting by dragging (#44) also needs a way to play an animation while an element leaves the board.

## What Changes

- A newly placed sticky note pops in; a deleted one shrinks away instead of vanishing. The same applies when undo or redo brings a note back or takes it away, and when another person adds or deletes one. Elements that are already there when a board opens do not pop in.
- While a sticky note is dragged it lifts: a larger shadow and a slight tilt. When it is let go it settles back with a small spring.
- Elements changed by somebody else, and elements changed by undo or redo, glide to their new place and size instead of jumping. Lines attached to them follow along.
- A change of colour fades over a short time; resizing by others or by undo and redo is eased like moving. Moving and resizing by the person's own pointer stays direct, so that nothing lags behind the pointer.
- With `prefers-reduced-motion: reduce` none of this moves: elements appear, change and disappear at once, and a dragged note does not tilt.
- Only what is on screen is animated, and a change to very many elements at once is shown without animation, so that big boards stay smooth.
- The way an element leaves the board can be chosen by the caller, so that #44 can let a note crumple into the bin.

No data model, server or API changes. Exporting a board as an image is unchanged.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `whiteboard-canvas`: new requirements for how sticky notes appear, disappear and lift while dragged, for eased changes from undo and redo, for reduced motion on the board, and for keeping big boards smooth.
- `whiteboard-collaboration`: new requirement that changes of others glide into place instead of jumping.

## Impact

- Frontend only: `frontend/src/whiteboard/` (`Canvas.tsx`, `ElementView.tsx`, a new module for the motion of elements), `frontend/src/index.css` (keyframes and the reduced-motion rule for the board).
- The store has to tell the canvas where a change came from (own gesture, undo or redo, another person), without changing what it stores.
- Tests: unit tests for the motion module, end-to-end tests in `frontend/e2e/` next to the existing `motion.spec.ts`.
- #44 (bin) builds on the leave animation added here.
