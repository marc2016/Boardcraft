# Proposal

Issue: #342

## Why

Two everyday actions of the selection menu are missing from the assistant's tools. It cannot bring elements to the front or send them to the back, so a frame it draws around existing notes covers them. And it cannot copy: "make three more of this card" means reading the card and rebuilding it from its properties, which loses what the tools cannot write (reactions of a note, ink on a note, the format of text, images) and costs a round per try.

## What Changes

- A new tool `order_elements {ids, to: "front" | "back"}` does what "Bring to front" and "Send to back" do in the app, for many elements at once, keeping their order among themselves.
- A new tool `duplicate_elements {ids, copies?, dx?, dy?}` copies elements on the board as "Duplicate" does: with everything in them, unlocked, lines between copied elements joined to the copies, groups as new groups, topics with their branches, notes with their ink and reactions. It returns the new elements, so that the assistant can go on to change the copies ("and call them A, B and C").
- New shapes the assistant draws as a background are placed behind what they surround: the instructions tell it to send frames to the back.
- Both tools are offered in the panel and over MCP, to editors and owners.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: order of layers and copies.
- `mcp-server`: the two tools.

## Impact

- Backend: new `app.boardcraft.whiteboard.ElementCopies` (the rules of `duplicateSelection` in `frontend/src/whiteboard/actions.ts` on the server), `BoardTools.orderElements` and `duplicateElements`, two entries in `BoardToolCatalog`. `ElementCopies` is also what #343 uses to copy elements to another board.
- Frontend: step lines in eight languages; the tab that asked lays out maps that got copied topics (as planned in #338).
- No migration.
