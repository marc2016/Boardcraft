# Proposal: Sticky notes with a folded corner

Issue: #112

## Why

A sticky note is drawn as a flat rounded rectangle with a soft shadow (`ElementView.tsx`). Next to the paper-like motion from #40 (pop in, lift and tilt while dragged, shrink away) and the crumpling into the bin from #44, it still looks plain. A dog-eared corner makes a note read as paper at a glance, and letting that corner lift while the note is picked up makes dragging feel like taking a real note off the wall.

## What Changes

- Every sticky note shows one folded corner at the bottom right: the corner is cut away and folded over onto the note, showing the slightly darker back of the paper with a small shadow under the fold. Its size follows the note's size within fixed bounds.
- While a note is dragged (the lift from #40), the folded corner lifts off the paper and its shadow grows, as if the paper curled; when the note is let go, the corner settles back flat with the same spring as the note. This works the same with a mouse, a pen and a finger.
- Under `prefers-reduced-motion: reduce` the corner is folded but never moves.
- The fold is drawing only: what a note holds, where it can be clicked or tapped, its text, its reactions and how its ink is kept are unchanged. Ink on the note stays clipped to the paper, which now has the corner cut away.
- Exported pictures and board previews show the folded corner, flat.
- Others see the folded corner but no lift, as today.

No data model, server or API changes.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `whiteboard-canvas`: a new requirement for the folded corner of sticky notes and its look in exported pictures; the lift of a dragged note and reduced motion on the board now include the corner; ink on a note is clipped to the paper with the corner cut away.

## Impact

- Frontend only: `frontend/src/whiteboard/ElementView.tsx` (the note's paper, the fold and the ink clip), `frontend/src/whiteboard/model.ts` (the back colour of each note colour), `frontend/src/index.css` (the lift of the corner and reduced motion).
- Builds on #40 (`data-lifted`, `--ease-spring`, reduced motion on the board) and fits #44 (the note crumples with its corner folded).
- Tests: unit tests for the paper outline and fold size, end-to-end tests in `frontend/e2e/motion.spec.ts` (lift of the corner, reduced motion, touch) and an update of tests that read the note's paper as a `<rect>`.
- Related: dark scheme #14 (not there yet; browsers' forced darkening is turned off by #109), real-device touch check #86.
