# Proposal

Issue: #88

## Why

When someone writes or draws with the pen on a sticky note, the ink belongs to the note. Today every stroke is a free `pen` element that nothing ties to the note below it, so moving the note leaves the handwriting behind, and deleting or duplicating the note does not touch it. The ink should stay on the note and go wherever the note goes.

## What Changes

- **Ink on a note:** a pen stroke that starts on a sticky note and lies mostly inside it belongs to that note. The stroke stays its own element and names its note; the note's own data does not change.
- **Moves along:** moving the note, by dragging, with the arrow keys, by aligning or distributing, moves its ink. Duplicating the note duplicates its ink onto the copy, deleting the note deletes its ink, and undo and redo treat the note and its ink as one step.
- **Resizing gives room, not scale:** resizing a sticky note does not scale or move its ink. A bigger note gives more room to draw; a smaller one hides what lies outside. Scaling a note together with its ink is a different function and not part of this change.
- **Order and clipping:** ink is drawn right above its note and below every element in front of the note. Ink that sticks out over the edge of the note is clipped at the edge, not deleted: the hidden part stays in the stroke and shows again when the note grows over it. Exported pictures and the board preview show the clipped look.
- **Clicking ink selects the note:** a click or drag on a note's ink acts on the note, so a note can be grabbed by its handwriting. A click on the ink of a note that is already selected selects that stroke alone. A stroke that is moved on its own belongs afterwards to the note it then lies mostly inside, or to none.
- **Live and compatible:** strokes on notes are shared with everybody like any other change, and the server checks and keeps the reference to the note. Strokes drawn before this change stay free on the board. A stroke whose note is gone is shown as a free stroke.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: new requirements for strokes that belong to a sticky note: how a stroke comes to belong to a note, moving, duplicating, deleting and undoing them with the note, resizing the note, drawing order and clipping, selecting, exporting, and the server's check of the reference.

## Impact

- **Frontend, board model** (`frontend/src/whiteboard/model.ts`): `PenData` gets an optional `note` field with the id of the note.
- **Frontend, new module** for ink on notes: which note a stroke belongs to, the ink of a note, and the moves, copies and deletions that carry it along.
- **Frontend, gestures and actions** (`Canvas.tsx`, `actions.ts`, `store.ts`): the pen gesture decides the note at the end of the stroke; moving, nudging, aligning, distributing, duplicating and deleting take the ink along; hit testing gives a note's ink to the note.
- **Frontend, drawing** (`Canvas.tsx`, `BoardPicture.tsx`, `ElementView.tsx`): a common drawing order that puts ink right above its note, clipped to the note.
- **Backend** (`ElementCheck.java`): a pen element may carry a `note` id, which is checked like the element of a line end and kept.
- **Tests**: unit tests for the new module and the store, board screen tests for the gestures, server tests for the check.
- Related but not part of this change: the eraser (#87) erases ink on notes as well, as it erases strokes; the same idea for shapes and frames, groups (#7) and stacks of notes (#41).
