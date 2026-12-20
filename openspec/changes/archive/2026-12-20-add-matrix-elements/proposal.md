# Proposal

Issue: #387

## Why

Prioritising with a 2×2 matrix (effort and value, urgent and important, probability and impact) is a classic workshop method. Today it is drawn by hand with shapes and lines: notes do not belong to a quadrant, the axes have to be built every time, and nobody can tell at a glance how many notes ended up where.

## What Changes

- **New element "Matrix".** A new tool in the toolbar (key `X`) places a 2×2 matrix: two named axes (along the bottom and up the left side), four quadrants, each with a title, a colour and a count of the notes in it.
- **Templates.** A new matrix starts as "Effort / value" (Quick wins, Big bets, Fill-ins, Time sinks). The selection bar offers the templates "Effort / value", "Urgent / important" (Eisenhower), "Probability / impact" (risk) and "Blank"; choosing one sets the axes, titles and colours in one step. Texts come in the language shown.
- **Notes snap in.** Whatever is dropped with its middle on a matrix lies in it and moves with it; its place inside stays free, so that "a bit more value" can be shown. While notes are dragged over a matrix, the quadrant under the pointer lights up. Resizing a matrix keeps what lies in it at the same place relative to the quadrants. A matrix lies below every element apart from rooms.
- **Grabbed at its edges.** A matrix is grabbed by its axes, its edge and the title line of a quadrant, so that inside the quadrants people select and pan the board as usual. A double click on a title or an axis name edits it.
- **Reading the result.** Each quadrant shows how many notes it holds (the counts can be hidden). Screen readers hear the axes and the counts. The assistant reads, for every matrix, which notes lie in which quadrant.
- **Everywhere.** Matrices show in the board picture, in PNG and PDF export, in board files and in the time machine. The server checks them, with limits on the length of each text.

Decided here, as the issue asks: the matrix is an element of its own, not a variant of the table (#188). A table puts notes into cells in a fixed layout and orders them; a matrix keeps each note's free position, which is the point of it. Membership by position, as in rooms (#270), needs no field on the note.

## Capabilities

### New Capabilities

- `matrix-elements`: placing a matrix, its axes, quadrants and templates, what lies in it and moves with it, counts, editing names, reading by assistants and screen readers, and the server's check.

### Modified Capabilities

None. The toolbar entry and its key are part of the new capability.

## Impact

- Frontend `frontend/src/whiteboard/`: element type `matrix` in `model.ts`; a new module `matrix.ts` (layout, templates, quadrants, what lies in it); drawing in `ElementView.tsx`; moving and resizing with its contents (`ink.ts`, `roomContents.ts`, `Canvas.tsx`); names edited in `TextEditor.tsx`; templates and counts in the selection bar; the toolbar entry and key; texts in all eight languages.
- Backend: `ElementCheck` learns `matrix`; `BoardFiles` and the MCP tools know the type; the assistant's board reading lists the notes per quadrant.
- Tests: unit tests for the layout and the contents, `ElementCheckTests`, an MCP reading test, component tests and an end-to-end test.
