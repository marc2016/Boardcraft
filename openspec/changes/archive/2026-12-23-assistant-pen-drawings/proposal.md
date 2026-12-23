# Proposal

Issue: #419

## Why

People draw on a board with the pen, the assistant cannot: "draw a lion" is answered with "I cannot draw with the pen", because pen strokes were left out of the tools so far. A language model is good at describing a picture as lines and curves, the form of SVG path data, and a pen stroke on a board is nothing but a run of points, so the server can turn one into the other.

## What Changes

- A new tool `draw_with_pen` for the assistant on a board, the MCP server and the public API. It takes up to 200 strokes, each as SVG path data (`M L H V C S Q T A Z`, absolute or relative) with a pen colour, a width from 1 to 32 and the flag `highlight` for a see-through stroke, and optionally where the drawing goes (`x`, `y`) and how wide it is on the board (`w`).
- The server turns the paths into ordinary pen strokes: curves become points close enough to look round, corners stay sharp, every part of a path that starts with a move is a stroke of its own. Several strokes of one call form a group, so that the drawing moves as one. People move, recolour, erase and extend it like strokes of their own.
- Detailed pictures are drawn in several calls: with `canvas`, the size of the paths' coordinate system, every call places its strokes on the same canvas, and with `drawing` they join the drawing of the first call. The assistant's instructions scale the effort with the request, up to about ten calls of 200 strokes.
- `read_board` gives the strokes of a drawing as one entry of type `drawing`, so that a picture of hundreds of strokes does not fill what a model reads of a board; `move_drawing` moves a whole drawing.
- `update_elements` moves a pen stroke with `x` and `y`, so that a drawing can be moved afterwards. Its colour could be changed already.
- The assistant's instructions say when to draw and how: line drawings from many short strokes, no filled areas, highlighter strokes for a touch of colour. The sentence that it cannot draw goes.
- The panel shows the step as "Drew 24 strokes with the pen", in all eight languages, and the overview "What can you do?" has an entry for drawing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: drawing with the pen; the example of what the assistant cannot build changes.
- `mcp-server`: the tool `draw_with_pen`, moving pen strokes.

## Impact

- Backend: new `PenPaths` (SVG path data to points) and `DrawTools` in `app.boardcraft.mcp`, the tool in `BoardToolCatalog`, moving strokes in `BoardTools.updateElements`, the assistant's instructions in `AssistantRuns`.
- Frontend: one step line and one entry of the overview in `AssistantPanel`, their texts in the eight language files.
- README: the tool in the lists of what assistants do.
- No migration, no new element type: the strokes are `pen` elements as the app draws them.
