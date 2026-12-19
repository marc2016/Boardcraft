# Proposal

Issue: #336

## Why

A sticky note with a lot of text grows taller today, so the notes on a board end up in
different sizes and a full note stands out of a tidy row. On paper, people write smaller
when a note gets full; Boardcraft should do the same.

## What Changes

- The text of a sticky note is set in the usual 16 px while it fits. When it does not, it
  gets smaller a pixel at a time until it fits, down to 10 px.
- Only text that does not fit even at 10 px makes the note taller, as all text does today.
- Making a note larger lets its text grow back towards 16 px; making it smaller shrinks
  the text first and the note only stops at the smallest size.
- A note made by the assistant, an MCP tool or an import too small for its text shows the
  text smaller still instead of letting it spill out of the note.
- Shapes, free text and mind map topics keep their sizes as they are.

## Capabilities

### Modified Capabilities

- `whiteboard-canvas`: sticky notes fit their text by setting it smaller first.

## Impact

`frontend/src/whiteboard/geometry.ts` (`textLayout` for notes), its tests. Nothing is
stored: the size follows from the note and its text, so existing boards show their full
notes smaller at once, and notes that grew earlier keep their height.
