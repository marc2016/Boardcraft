# Design

## Context

A stroke is one `pen` element: `points` (x and y in turn, board coordinates), `color`, `width`, optional `highlight`, `note` (ink on a sticky note) and, since #7, `group`. Ink keeps board coordinates; turning a note turns the points of its ink, so a stroke's points always are where it is drawn. Changes inside `store.begin()`…`commit()` form one undo step and are sent as they happen.

## Decisions

### Erasing as pure geometry (`eraser.ts`)

`erase(stroke, from, to, radius)` takes one move of the eraser, the segment from `from` to `to` with the eraser's radius, and returns `null` when the stroke is not touched, or the list of pieces that remain (possibly empty).

- The stroke is hit where a segment of it comes within `radius + width / 2` of the eraser's segment (segment to segment distance).
- A touched segment of the stroke is first divided into steps of at most half that reach, so that a long straight segment is cut where the eraser crossed it and not dropped whole. Untouched segments keep their points as they are.
- Points inside the reach are dropped; each run of remaining points becomes a piece.
- A piece is dropped when its length is below half the stroke's width (at least 1), since nothing of it would be seen beside the cap of the stroke. A one-point stroke (a dot) goes when it is touched.
- Every other array field of `data` with one entry per point (such as `pressures` from #39) is cut the same way; added points get interpolated values. Other fields are copied.
- A piece keeps the original's `z`; the first piece keeps nothing else of the original: every piece gets a new id, the original is removed. That makes undo and redo plain creations and deletions, and two people erasing the same stroke at once end with one of the two results instead of a mix of points.

### The gesture

- Pointer down with the eraser tool (or with the stylus eraser button, `buttons & 32`) opens a step and erases the spot; each move erases along the segment since the last position; pointer up commits. Escape or a second finger cancels the step like any other gesture.
- The radius is 10 screen pixels, so the eraser feels the same at every zoom (board radius = 10 / zoom). One fixed size keeps the first version simple; sizes can follow as their own issue.
- Candidates are the pen strokes whose bounds meet the eraser's segment, skipping locked strokes and strokes whose note is locked. Hidden strokes (folded mind maps etc.) are skipped like everything the board does not show.
- Elements created in the same drag are erased like any other, so going back and forth works.
- The selection drops erased strokes.
- Unlike other gestures, this step deletes elements while it is open, and the server passes the deletion back before the step ends. The store must not take that echo for somebody else's deletion (which would keep the original out of the undo step); an element the step already removed is left as the step's own removal.

### Feedback

A circle of the radius, outlined in grey, follows the pointer while the eraser is chosen and the pointer is over the board (mouse and stylus; with a finger it shows while the finger is down). The board cursor is `none` then. With `prefers-reduced-motion` nothing changes, since nothing is animated.

### Stylus eraser

Pointer events report the eraser end or button of Windows pens as `button === 5` / `buttons & 32`. Such a press erases whatever tool is chosen, without switching the tool. Safari on iPad reports no eraser for the Apple Pencil and passes no double tap to the page (#39 design), so nothing is done there.

## Risks

- Many small pieces after scribbling with the eraser: each piece is an element. Acceptable; the number is bounded by the points of the original.
- A stroke near `MAX_PEN_POINTS` gets a few added points where it is cut; pieces are cut down to the limit by dropping the extra added points, never the original ones.
