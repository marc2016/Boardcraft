# Proposal

Issue: #338

## Why

The assistant on a board (#143) and the MCP server (#142) create only sticky notes, shapes, free texts, arrows and lines. Asked for "a mind map about our launch" or "a table with the columns Keep, Drop, Try", the assistant has to say that it cannot, although these are the elements workshops are built from. It reads every kind of element already; it should be able to build them too.

## What Changes

- **Simple elements through `create_elements`.** The tool also creates icons, emojis, timers, parking lots, note pads, dot pools, mood meters, note inboxes (the QR element) and to-do lists with their entries, with the same defaults as a new element in the app. `update_elements` changes their own fields (label, title, time, mode, colours, named or anonymous, icon, emoji).
- **Mind maps.** A new tool `create_mind_map` takes a tree of topics and builds a map that is laid out like one made by hand. `add_topics` hangs new topics below an existing topic. The server gets the layout of maps for this, which only browsers had.
- **Tables.** A new tool `create_table` builds a table with named columns and rows and can fill its cells with sticky notes. `sort_into_table` puts existing notes into cells, and `change_table` adds, renames and removes columns and rows.
- **To-do lists.** `change_todo_list` adds, writes, ticks, moves and removes single entries, through the same path as an edit in the app.
- **Icons by word.** A new reading tool `search_icons` finds the names of the shipped icons, which the model cannot know.
- **Images and videos by address.** `create_elements` takes an image by its `https` address: the server fetches it, checks it like an upload and stores it with the board. A video is created from a YouTube or Vimeo link, as pasting the link does. In the panel, an address is only taken when the person typed it in the request, so that text on the board cannot make the server call an address.
- **Reading shows more.** `read_board` gives the fields of the special elements that it left out so far (columns, rows and cells of tables, time and mode of timers, colours of pools, labels).
- Pen drawings stay out: a model draws strokes badly, and shapes and lines do the job.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: what the assistant can build, and the rule for addresses.
- `mcp-server`: the new tools and element kinds for outside assistants.

## Impact

- Backend `app.boardcraft.mcp`: `BoardTools` grows by the new kinds and is split (`ElementSpecs` for the defaults per kind, `StructureTools` for mind maps, tables and to-do lists); `BoardToolCatalog` gets the new tools. New `app.boardcraft.whiteboard.MindMapLayout` and `TableCells`, ports of the pure layout functions in `frontend/src/whiteboard/mindmap.ts` and `tableLayout.ts`, kept in step by shared test cases. `BoardRooms` gets an entry for to-do changes from tools. `AddressCheck` moves from `mcp` to `web`, used by the new `ImageFetch`.
- Frontend: the panel's step lines name the new kinds, in all eight languages; the tab that asked lays out the maps a request touched with measured text sizes, inside the request's undo step.
- No migration. No new setting: videos follow the existing switch, images the existing storage.
- Related: #341 starts timers and opens inboxes; #339 formats text; #342 copies elements.
