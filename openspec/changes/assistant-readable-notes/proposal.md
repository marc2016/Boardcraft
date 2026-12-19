# Proposal

Issue: #356

## Why

Sticky notes that the assistant or an MCP client creates are often hard to read. The
model gets no hint how much text fits on a note, so it writes whole sentences or
paragraphs, and the server keeps the note at 144 by 144. Since #336 the browser then sets
the text smaller and smaller, down to 4 px, instead of letting it spill out.

## What Changes

- The tool descriptions and the assistant's instructions say that a sticky note holds one
  short point (about 3 to 12 words), and that longer content goes into several notes, a
  shape or a free text.
- The server sizes notes for their text as the web app does where text is typed: the
  text may get smaller down to 10 px, and a note that does not fit even then grows taller.
  This happens in `create_elements`, in `update_elements` when text or width change, and
  for the notes of a new table.
- Elements of the same `create_elements` call that the model placed below a note that
  grew move down by as much, so a column of notes does not overlap.
- The result of `create_elements` says how many notes were made taller.
- The server estimates text widths (shared with the mind map layout); shared cases check
  that the web app would not make a note the server sized any taller.

## Capabilities

### Modified Capabilities

- `mcp-server`: notes created or changed by tools are high enough for their text.
- `board-assistant`: the assistant writes short notes.

## Impact

Backend `app.boardcraft.whiteboard` (new `TextEstimate`, `NoteFit`; `MindMapLayout` uses
`TextEstimate`), `app.boardcraft.mcp.BoardTools`, `StructureTools`, `BoardToolCatalog`,
`app.boardcraft.assistant.AssistantRuns`. Shared layout cases under
`backend/src/test/resources/layout-cases/note`, checked by `LayoutCasesTests` and
`frontend/src/whiteboard/layoutCases.test.ts`. No stored data changes; existing notes stay.
