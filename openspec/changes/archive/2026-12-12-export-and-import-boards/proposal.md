## Why

Issue: #63

A board can only be exported as a PNG, which cannot be opened again. Members want to
keep a copy, move a board between servers or share it with someone elsewhere.

## What Changes

- "Export as Boardcraft file" in the board menu, for every member: a `.boardcraft` file
  (ZIP) with `board.json` (format `boardcraft-board`, version 1, name, background, the
  elements as the server stores them, a list of images) and the images under `images/`.
  Members, roles, invite links, reactions and history are not included.
- "Import board" in "All boards" creates a new board owned by the importer, with the
  same checks as live changes (element rules, at most 5,000 elements, 10 MB per image,
  100 MB per file). Element types this version does not know are left out and counted;
  a broken element refuses the whole file; a newer format version is refused with a
  clear message.
- Endpoints `GET /api/boards/{id}/export` and `POST /api/boards/import`.

## Capabilities

### New Capabilities

- `board-files`: exporting a board as a file and importing it again.

### Modified Capabilities

## Impact

- Backend: `BoardFiles` (whiteboard package, reuses `ElementCheck`), `BoardController`.
- Frontend: board menu entry, overview button, `api.ts`.
- No migration.
