# Proposal

Issue: #403

## Why

Polls (#386) can be placed and voted on in the app, but the assistant and the MCP server do not know them: they cannot create a poll, and reading a board says nothing of its result. "Make a poll about lunch" and "what did the poll say?" both fail.

## What Changes

- `create_elements` takes `type: poll` with `question`, `options` (2 to 10 answers) and the flags `multi`, `named`, `hidden` and `closed`, sized like a new poll in the app.
- `update_elements` changes a poll's question, answers and flags. An answer that keeps its text keeps its id and so its votes; the poll grows with new answers as in the app. Votes themselves still change only through the board's poll messages.
- `read_board` gives a poll's question, settings, how many voted and, unless the result is hidden, the votes per answer; on a named poll also the names of who chose each answer, as the poll shows them. While the result is hidden, only the number of voters is told, so the assistant cannot reveal what the board hides.
- The assistant's instructions name polls and say that a hidden result stays hidden.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: building polls and reading their result.
- `mcp-server`: the poll kind and what reading gives of it.

## Impact

- Backend: `ElementSpecs` (kind `poll`, changing answers), `BoardTools` (reading a poll), `BoardToolCatalog`, the assistant's instructions.
- No frontend change, no migration.
