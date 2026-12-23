## Why

Issue: #427

A shape that the assistant (or an MCP client or the public API) makes keeps the size it was
given, or the usual 176 by 104, even when its text does not fit in it at the text size of its
format. The shape is drawn in that size with its text spilling over. As soon as someone changes
its format in the app, the app grows the shape to fit its text, so the shape suddenly jumps to
another size. Sticky notes are already sized for their text on the server.

## What Changes

- The server makes a shape that a tool creates, or whose text, format, size or kind a tool
  changes, high enough for its text in its format, as the app does when text is typed or
  formatted. A shape is never made lower. Elements of the same `create_elements` call below a
  shape that grew move down, as below a note.
- The result of `create_elements` counts shapes that grew together with notes; the tool
  description says that shapes grow too.

## Capabilities

### New Capabilities

### Modified Capabilities

- `mcp-server`: shapes, not only notes, are made high enough for their text.

## Impact

- Backend: new `ShapeFit` next to `NoteFit`; `BoardTools.createElements` and
  `BoardTools.updateElements`; tool description in `BoardToolCatalog`.
- No change to the web app, the data or the database.
