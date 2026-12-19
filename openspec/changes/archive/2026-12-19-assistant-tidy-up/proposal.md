# Proposal

Issue: #361

## Why

People want to ask the assistant to tidy up a messy board: "tidy up the board", "sort the
notes by colour", "group the ideas by topic". Today the assistant only has
`arrange_elements` (a row, column or grid of given ids) and has to plan every position
itself, which goes wrong on large boards: overlaps, groups torn apart, mind maps and
tables broken up, and many tool rounds.

## What Changes

- A new tool `tidy_up` for the assistant and the MCP server lays out the whole board, or
  the blocks of given elements, in one step and one undo step.
- Elements that belong together move as one block: a group, a mind map, a table with its
  notes, a room or anonymous area with what lies in it, a voting dot with the element
  under it. Arrows follow the elements they are docked to. Locked blocks stay.
- Modes: `compact` keeps the rough arrangement and aligns it in rows without overlaps;
  `by_color` and `by_type` sort into clusters; `clusters` takes the model's own clusters,
  each with a name that becomes a heading above it, for sorting by meaning.
- The result starts where the tidied elements were; if it would cover elements that stay,
  it goes to the right of everything.
- The panel shows the step as "Tidied up N elements" in all eight languages, and the
  assistant's instructions point to `tidy_up` for reordering many elements.

## Capabilities

### Modified Capabilities

- `mcp-server`: a tool to tidy up a board.
- `board-assistant`: the assistant tidies up with it.

## Impact

Backend: new `app.boardcraft.mcp.TidyTools`, `BoardToolCatalog`, `AssistantRuns`.
Frontend: `AssistantPanel.tsx` step line, `assistant.steps.tidied` in all eight message
files. No stored data changes.
