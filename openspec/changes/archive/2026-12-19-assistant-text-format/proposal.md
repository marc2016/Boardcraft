# Proposal

Issue: #339

## Why

People format the text of a shape in the panel "Text format" (#296): alignment both ways, font, size, bold, italic, underlined, struck through. The assistant and the MCP server can set none of this; of all looks of text they reach only the colour and the size of a free text. "Make the headings bold and left-aligned" ends with the assistant saying it cannot.

## What Changes

- `create_elements` and `update_elements` take the format of a shape's text: `align`, `valign`, `font`, `textSize`, `bold`, `italic`, `underline`, `strike`, with exactly the values of the app.
- `read_board` shows the format of a shape where it differs from the default, so that the assistant can answer "which boxes are bold?" and copy a look from one shape to others.
- The assistant's instructions say what has a format and what has not: shapes have all of it, a free text has size and colour, sticky notes and mind map topics have none. Asked to make a note bold, the assistant says so.
- Format for sticky notes and free texts does not exist in the app. It is a feature of its own and is filed as a separate issue; once the app has it, the tools take the same fields for those kinds.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: the assistant sets the format of text in shapes.
- `mcp-server`: the tools take and show the format.

## Impact

- Backend `app.boardcraft.mcp`: `BoardTools` (create, update, summary) and the schemas in `BoardToolCatalog`. `ElementCheck` already checks every value.
- Frontend: no change apart from nothing; the step lines stay ("3 elements changed").
- No migration, no new texts.
