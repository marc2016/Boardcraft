# Design

## Context

See proposal.md for the motivation and specs/whiteboard-canvas/spec.md for the behaviour.

- Every element is a separate, immutable object in `BoardStore` (`frontend/src/whiteboard/store.ts`). Changes are made inside a step (`begin`/`set`/`remove`/`commit`, or `run`), and one step is one history entry. Each changed element is sent to the server on its own and versioned on its own.
- A stroke is a `pen` element with absolute board coordinates in `PenData.points`. `moved()` and `resized()` in `geometry.ts` shift and scale them.
- Lines already refer to other elements: `LineEnd.element` holds an id, the server checks it as an id (`ElementCheck.end`), and a missing element falls back to the stored `x`/`y`. Board copies and templates keep element ids (`BoardCopies`), so references survive them.
- Moves happen in several places: the move gesture and the resize gesture in `Canvas.tsx`, and `nudgeSelection`, `alignSelection`, `distributeSelection`, `duplicateSelection` and `deleteSelection` in `actions.ts` (deletion via `store.removeWithLines`).
- The board, the PNG export and the preview draw elements in `inOrder` order: `Canvas.tsx` with motion and leaving elements, `BoardPicture.tsx` plainly. Both use `ElementView`. A note is drawn as rounded rectangles (`rx` 5).
- There is no clipboard for elements; "copying" in the issue is duplicating.

## Goals / Non-Goals

**Goals:**

- One rule for which note a stroke belongs to, used when drawing and when a stroke is moved on its own.
- The ink follows every move of its note without each caller knowing about ink.
- The board and the exports draw ink the same way, from one ordering function.

**Non-Goals:**

- Scaling a note together with its ink. That is a different function and can become its own issue.
- Ink on shapes, frames, groups (#7) or stacks of notes (#41), and the eraser (#87).
- Turning old free strokes into ink on notes.

## Decisions

### A reference on the stroke, not strokes inside the note

`PenData` gets an optional `note?: string`, the id of the note. The points stay absolute board coordinates.

- Alternative: the strokes become part of `NoteData`. Rejected: a note and its ink would be one element with one version, so writing on a note while someone else edits its text would conflict. A stroke could no longer be selected, recoloured or erased (#87) as an element, and the 5,000 point limit per element would apply to all of a note's ink at once.
- Alternative: points relative to the note. Rejected: every client that does not know the field (an older one, before its update) and every place that draws, hits or bounds a stroke would have to know the note. With absolute points, a stroke without a note, or with an unknown note, is simply a free stroke where it is, and moving a note is moving its strokes with `moved()`.
- Cost: moving a note changes and sends each of its strokes. Notes carry a handful of strokes, and the server already takes batches of changes from one gesture.

### A small module for ink on notes

A new module `frontend/src/whiteboard/ink.ts` holds the rules, so that gestures and actions stay short:

- `noteOf(stroke, scene)`: the note a stroke belongs to, if the note exists. Unknown or missing notes give `undefined`.
- `inkOf(noteId, elements)`: the strokes of a note, in their order.
- `owningNote(stroke, elements, scene, start?)`: the note a stroke should belong to by the rule in the spec. More than half of the points inside the note's box. For a new stroke, `start` also requires that the topmost element at the start point is the note or a stroke that belongs to it. Among several notes the topmost wins.
- `withInk(elements, all, scene)`: the elements together with the ink of every note among them, without duplicates. Used where a selection is acted on as a whole.
- `visibleAt(ordered, point, tolerance, scene)`: the topmost element at a point as it is drawn, with ink hit only inside its note.

### The ink is carried along in the store's step, by explicit calls

Every place that moves notes sets them through one helper, `setCarrying(store, next)` in `ink.ts`. It sets the element and, when it is a note whose middle moved, moves the note's strokes by that shift, at their size:

- Move, nudge, align, distribute: the middle moves as far as the note, so the ink keeps its place on the note. Strokes that are moved along with their note are taken out of the moved elements first (`withoutCarried`), so they move once.
- Resizing as part of several elements: the ink moves with the note's middle and is not scaled.
- Resizing the single note at its own handles: the note is set with `store.set`, without the helper, so the ink stays where it is on the board.

Alternative: `BoardStore.set` could move the ink of every note whose `x`/`y` changes. Rejected: it cannot tell a move from a resize at the left or top handle, where the position changes but the ink must stay. It would also move ink when a remote change, an undo or a load sets a note, and those already carry the strokes' own changes. Explicit calls in the few movers are easy to test, and a test per mover guards against a mover that is missed.

Since every call happens inside the same step, undo and redo replay the note and its strokes as one entry without changes to the history.

### Duplicating and deleting

- `duplicateSelection` widens the originals with `withInk` before it copies. It maps the copied strokes' `note` to the copy's new id, the same way it already maps line ends.
- `deleteSelection` widens the ids with `withInk` before `removeWithLines`, so the strokes go in the same step.
- A stroke whose note is gone some other way, such as a remote deletion that crossed a new stroke, stays as it is and is drawn free. Nobody rewrites it.

### Deciding the note of a stroke

- **New stroke:** at the pointer up of the pen gesture, `owningNote` with the start point. The `note` is set on the stroke before `commit`, so the stroke is sent once, with its note.
- **Moved stroke:** after a move gesture, nudge, align or distribute that moved strokes without their note, each such stroke gets `owningNote` without the start condition, and `note` is set or removed in the same step.

### Drawing order and clipping

A new function `drawOrder(elements, scene)` in `ink.ts` returns the elements for drawing. Free elements come in `inOrder` order. Every stroke whose note exists comes right after its note, in the strokes' own `z` order, instead of at its own `z`. Both `Canvas.tsx` and `BoardPicture.tsx` use it in place of `inOrder` and `store.all()` for drawing.

The ink of a note is drawn inside a `<g clip-path>` whose clip is the note's rounded rectangle, with a `clipPath` per note with ink. The ids come from the note id, made safe for an id. In the canvas the clip rectangle uses the displayed (gliding) note, so ink and note glide together. Strokes that are leaving are drawn unclipped. The lift of a dragged note (`lifted`) applies to the group of note and ink, so the ink lifts with it.

- Alternative: draw ink inside `ElementView` of the note. Rejected: the strokes are their own elements with their own keys, selection outlines and motion. Grouping them in the drawing loop keeps `ElementView` as it is.
- Hit testing does not use the drawing order. The store's `z` order stays the source of truth for everything else.

### Hit testing and selection

`elementAt` is used with a wrapper in the canvas:

- A hit on a stroke that belongs to a note counts only where the point is inside the note. Outside it the stroke is hidden and not hit.
- A hit on such a stroke resolves to its note, unless that note is the only selected element. Then the stroke is the hit, but a drag that starts there still moves the note: the stroke becomes the selection only on a click without a drag. This uses the same `collapse` idea the move gesture already has. A stroke that is selected itself stays the hit, so it can be dragged on its own.
- The marquee selects a note's strokes only when they are free. Ink comes along with its note through `withInk` when the selection is acted on, so it is not shown as separately selected.
- Strokes drawn above the note in the drawing order are hit before the note, because the order of `store.all()` puts strokes made later above the note anyway. Where this is not so, as with a note brought to the front over its ink, the wrapper looks for ink of the hit note at the point first.

### Server

`ElementCheck.pen` keeps an optional `note`: missing or `null` stores a free stroke, an id is checked with `id()` and stored as a string, and anything else is refused with `invalid_element`. The server does not check that the note exists or is a note, as it does not for line ends: deletions and new strokes can cross, and the client treats an unknown note as none. `BoardCopies` needs no change, because ids are kept.

### Reading order

`reading.ts` describes a note with ink as a note "with drawing", and keyboard focus skips strokes that belong to an existing note, so that the note and its ink are one stop.

## Risks / Trade-offs

- [A mover forgets to carry the ink] → One test per mover in `store.test.ts`/`actions.test.ts` and in the board screen tests, and a single helper to call.
- [A remote client sees note and strokes arrive in separate messages and for a moment apart] → The changes of one step are sent together, and motion glides all of them over the same time. A short gap on a slow line is acceptable.
- [Clients before the update drop `note` when they change a stroke, so it becomes free] → Clients are asked to update (#68). Losing the reference only frees the stroke, it does not lose ink.
- [Many clip paths on big boards] → One `clipPath` per note with ink only. Boards beyond `MAX_ANIMATED` already skip motion. Measure with a board of a few hundred notes during the work.
- [Bringing a single stroke to the front or back has no visible effect while it belongs to a note] → It is reordered among its note's strokes, which is the expected outcome.

## Migration Plan

No data migration. Existing strokes have no `note` and stay free. The server change is backwards compatible: strokes without `note` are stored as before. After a rollback, the older server drops `note` from strokes that change from then on, which frees them without losing ink. Older clients draw strokes with a `note` as free strokes.
