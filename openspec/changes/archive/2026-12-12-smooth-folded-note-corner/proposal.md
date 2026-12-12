# Proposal: A folded note corner that looks right and keeps up in Safari

Issue: #136

## Why

The folded corner from #112 looks odd in Safari on a Mac, and dragging a note shows glitches there. The lifted corner was animated with a CSS transform around a `fill-box` origin and its shadow with a blur filter, on paths whose geometry changes on every frame of a drag. WebKit keeps a stale origin for such SVG elements and repaints blurred SVG poorly while it moves, and the three-part transform wobbles while it is interpolated. The flat fold also had a hard-edged offset shadow, and the note's shadow showed as a grey sliver along the cut.

## What Changes

- The flat and the lifted corner are both drawn as plain paths at their place; lifting a note cross-fades from one to the other with opacity only. No transform and no filter on the corner.
- The fold casts a softer shadow made of two light layers that reach onto the paper; lifted, the corner is narrower and its shadow reaches further.
- The note's shadow is cut a little more than the paper, so nothing grey shows along the cut.
- Pictures carry no styles: the lifted corner is hidden there by its own attribute.

No data model, server or API changes.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `whiteboard-canvas`: the folded corner keeps up with a moving note in every browser.

## Impact

- `frontend/src/whiteboard/ElementView.tsx`, `note.ts`, `frontend/src/index.css`; tests in `note.test.ts`, `BoardPicture.test.tsx`, `e2e/motion.spec.ts`, `e2e/board.touch.spec.ts`.
