# Proposal

Issue: #426

## Why

Marc had the assistant draw a floor plan of a flat with three rooms. The plan itself was right, but three things spoiled it: areas of colour were thick highlighter frames around bed, bath and sofa instead of fills; the title wrapped onto the drawing and the room names lay on furniture, walls and door arcs; and lines sat beside the wall they belonged to or ran through furniture, which the assistant could not know, because it never sees what it drew.

## What Changes

- **Filled pen strokes.** A pen stroke can carry `fill`, one of the fifteen shape colours, and `fillOpacity` (20 to 100): the area it encloses is filled, below its line. The app draws, selects, moves, copies and exports such strokes; the eraser's pieces of one are lines without a fill. `draw_with_pen` takes both for a stroke. The pen tool of the app does not offer fills yet.
- **Labels with a drawing.** `draw_with_pen` takes `labels`: texts at a point of the drawing's coordinates, anchored at their start, middle or end, in the sizes of free text. The server makes them free texts as wide as their words, so that nothing wraps, in the drawing's group, so that they move with it. The answer names labels that lie on lines of the drawing or on each other.
- **A look at the result.** In the panel a new tool `look_at_board` gives the model a picture of a part of the board, drawn by the server from the elements. The instructions tell it to look once after a drawing and to correct what is wrong. `move_drawing` moves the labels of a drawing with its strokes.
- The instructions describe fills, labels and the look, and no longer advise highlighter strokes for areas.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: filled pen strokes.
- `mcp-server`: fills and labels of `draw_with_pen`, labels move with a drawing.
- `board-assistant`: fills, labels, looking at the board.

## Impact

- Backend: `ElementCheck.pen`, `DrawTools`, `BoardToolCatalog`, new `BoardSketch` (elements to a picture with Java 2D), `AssistantRuns` (tool `look_at_board`, instructions).
- Frontend: `PenData`, `ElementView`, hit testing in `geometry.ts`, `eraser.ts`; one step line in the panel in eight languages.
- No migration: the new fields are optional parts of a stroke's data.
