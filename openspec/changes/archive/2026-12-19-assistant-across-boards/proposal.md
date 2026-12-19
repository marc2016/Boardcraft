# Proposal

Issue: #343

## Why

The assistant in the panel sees one board. "Take the open points from last week's retro", "copy this canvas to the board of team B" or "make a new board with these three notes" need a second board, and the person has to copy by hand. The MCP server can already read all boards of a person; the panel was bound to one board on purpose, so that text on a board cannot steer the assistant to another one. This change opens the door with the person's hand on it.

## What Changes

- **Finding boards.** In the panel the assistant can list the person's boards by name (`list_boards`, with a search word).
- **Reading another board needs a tap.** `read_other_board` and a search across boards return content only after the person allowed that board in the panel: "Let the assistant read 'Retro week 50'? Its content is sent to <provider>." with Allow and Not now. Allowed boards stay allowed for the conversation in this tab.
- **Copying between boards.** `copy_to_board` copies elements of the open board to another board the person may edit, and `copy_from_board` brings elements of an allowed board here, with their images. Writing to another board needs the same tap, worded "read and add to".
- **A new board.** `create_board {name}` creates an empty board owned by the person, at most three per request; the assistant can then copy elements into it. The panel shows a link "Open board".
- **Nothing else elsewhere.** On other boards the assistant does not change or delete existing elements; for that the person opens the board and asks there.
- **Respecting the other board.** A board whose owners switched the assistant off cannot be read or written from another board's panel.
- Over MCP, `create_board` and `copy_elements_to_board` are new; reading across boards exists there already.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: the assistant may reach other boards of the person after a tap; what it may do there.
- `mcp-server`: creating a board and copying elements between boards.

## Impact

- Backend `app.boardcraft.assistant`: grants (signed, per person, source board and target board), a new stream event `grant`, tools bound to the open board plus the cross-board tools; `app.boardcraft.mcp.BoardTools`: `createBoard`, `copyElements` on top of `ElementCopies` (#342) and the image copy of `board-images`.
- Frontend: the grant prompt in the panel, re-sending the request with the grant, "Open board" links, texts in eight languages.
- No migration.
- Needs #342 (`ElementCopies`).
