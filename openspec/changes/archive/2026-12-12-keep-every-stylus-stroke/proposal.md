# Proposal

Issue: #151

## Why

Writing with the Apple Pencil on an iPad, not every stroke is taken. iPadOS takes a Pencil's touches for itself where it can, for handwriting (Scribble) or as a double tap; Safari then swallows the stylus's `pointerdown` or sends `pointercancel`. The board drops a cancelled stroke as it drops a cancelled finger gesture, so the stroke vanishes.

## What Changes

- The board cancels the stylus's own touch events (`touchstart` and `touchmove` with `touchType === 'stylus'`), the known way to keep Scribble from taking them; fingers and controls on the board (buttons, links, fields, players) are left alone.
- A stylus stroke that the browser cancels is kept as drawn, as if the stylus had lifted.

## Capabilities

### Modified Capabilities

- `stylus-input`: every stroke of a stylus is kept.

## Impact

- `frontend/src/whiteboard/Canvas.tsx`; e2e in `stylus.touch.spec.ts`.
- To check on the iPad: fast handwriting with Scribble on.
