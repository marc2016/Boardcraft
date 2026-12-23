# Proposal

Issue: #413

## Why

Rankings (#391) are read by the assistant and the MCP tools, with the combined result of own orders, but cannot be created: `create_elements` has no `ranking` kind, so "make a ranking of these options" fails.

## What Changes

- `create_elements` takes `type: ranking` with `title`, `entries` in their shared order (up to 50 lines of up to 200 characters, each with an optional note colour), `color`, `top` (places highlighted, 0 to 10, 3 if not given), and the flags `own` (each person sorts on their own), `named` and `frozen`. Without entries it gets three empty ones, as a new ranking in the app.
- `update_elements` changes `title`, `top`, `own`, `named` and `frozen` of a ranking. Its entries and own orders still change only through the board's ranking messages, so a change of the settings never overwrites what people sorted.
- The assistant's instructions name rankings and wheels of fortune among what it builds.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: building rankings.
- `mcp-server`: the ranking kind.

## Impact

- Backend: `ElementSpecs` (kind `ranking`, its changeable fields), `BoardToolCatalog`, a line in the assistant's instructions. The board checks the ranking as any other (`ElementCheck.ranking`).
- No frontend change: creating shows as "Created 1 element".
- No migration.
