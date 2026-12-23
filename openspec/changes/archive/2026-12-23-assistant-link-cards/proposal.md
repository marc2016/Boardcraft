# Proposal

Issue: #396

## Why

Link cards (#390) can be moved and resized by the assistant and the MCP tools, but not created, and reading a board gives only their title. "Put a card for https://… next to the agenda" fails.

## What Changes

- `create_elements` takes `type: link` with `url`. The server reads the page as for the toolbar (`LinkPreviews`: SSRF-safe fetch, title, description, site, preview picture kept as an image of the board, icon) and sizes the card as the app does: 320 by 288 with a picture, 320 by 120 with a title only, 320 by 72 with neither. At most five link cards per call.
- In the assistant panel a link card is made only for an address the person typed in the request, as for images: an address from the board or made up by the model is refused, so that a prompt in board text cannot make the server call out with board content in the address. Over MCP the caller reaches the internet by itself, so any web address is taken.
- `read_board` gives a link card's `url`, `site` and a shortened `description` besides its title.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: link cards by address.
- `mcp-server`: the link kind and what reading gives of it.

## Impact

- Backend: `ElementSpecs` (kind `link`, uses `LinkPreviews`), `BoardTools.summary`, `BoardToolCatalog`, the assistant's instructions.
- No frontend change, no migration.
