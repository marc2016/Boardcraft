# Design

## Why SVG path data

A model asked for raw points gives few of them, and a lion from forty straight pieces looks like it. Path data is what models have seen most of for drawings: a curve is one command, and the server makes the points. No new format has to be explained in the tool's description beyond "SVG path data".

Only the `d` attribute is taken, never a whole SVG: no shapes, transforms, styles or fills, so nothing has to be sanitised and nothing is rendered that the pen could not draw. Supported are `M L H V C S Q T A Z` in both cases, with the number forms of SVG (signs and dots without separators, exponents, flags of arcs written together).

## From a path to strokes (`PenPaths`)

1. The path is parsed into subpaths of lines and cubic curves; quadratic curves and arcs are converted to cubics (an arc in pieces of at most 90°). A subpath starts at every move; `Z` adds the line back to its start.
2. The drawing is scaled and moved as a whole: with `w` so that the box of all strokes is that wide (if it has no width, that high), otherwise one path unit is one board unit; with `x` and `y` the top left of the box of the strokes goes there, otherwise into free space to the right of the board's content, as `create_elements` places things.
3. Each subpath becomes the points of one stroke. A curve gets a point about every 3 board units, at least 6 and at most 400 for one curve. The app draws a stroke as a smooth line through the middles of its points (`strokePath`), which would round off a corner between two long lines; where the direction changes by more than about 20° the server therefore adds a point 0.5 units before and after the corner, which keeps it sharp without a segment of no length. A line longer than 24 units gets a point 8 units from each end, so that a slight bend between two long lines stays slight.
4. A stroke of more than 5,000 points (the board's limit) is thinned evenly. Points are rounded to a tenth of a unit.

A subpath that is only a move, or has no length, is a dot.

## Limits

Up to 200 strokes per call (as other tools: 200 elements), path data of up to 20,000 characters per stroke entry, 40,000 points in all, and a drawing of at most 10,000 board units in width and height. More is refused with a message that says what to reduce, and nothing is drawn. The MCP server holds the arguments against the tool's schema first, so a wrong colour or width is refused there; the tool checks them again for the assistant on a board and the public API, which pass arguments on as they are. The strokes count towards the token's 2,000 changed elements a minute like any other elements.

## Colours and widths

The seven pen colours of the app (ink, grey, red, orange, green, blue, purple) and any width from 1 to 32, as the board's check allows; without a width a stroke gets 4, the pen's medium. `highlight` draws see-through, as the highlighter does; with a width of 16 or more it gives a soft area of colour, the nearest thing to a fill that the pen has. Pressure is not used.

## One drawing, one group

Two or more strokes of one call get a new group id, as `group_elements` would give them: a click selects the whole drawing, and it moves, rotates and is deleted as one. People ungroup it in the app to change single strokes; the eraser works on grouped strokes as it is.

## Detailed drawings

Marc asked for much more elaborate drawings than a sketch of a few dozen strokes. One call is limited by what a model writes in one answer (16,000 tokens in the panel, about 200 strokes) and by 200 elements per call, so a detailed picture is drawn in passes: areas of colour, outlines, the parts with their inner lines, texture and background. Two things make the passes fit together:

- `canvas` (`w`, `h`): the size of the coordinate system of the paths. With it, `x`, `y` and `w` place and scale the canvas, not the box around the strokes of the call, which differs from call to call. The answer repeats the canvas as it lies on the board.
- `drawing`: the id of the drawing, which is the id of its group. New strokes get that group and lie on top.

A request has 20 rounds, so a picture can have a few thousand strokes; a board holds 5,000 elements. To keep such a drawing from flooding every later request, `read_board` (and with it what the panel sends with a request) lists the pen strokes of a group of two or more as one entry of type `drawing` with the box, the number of strokes and the colours. `types: ["pen"]` still gives the single strokes. In the panel, selected and last changed strokes are named by their drawing, and the step counts strokes.

`move_drawing` moves all strokes of a drawing in one call; moving 600 strokes with `update_elements` would take three calls and 600 computed places.

## Moving a drawing later

`read_board` gives a stroke's box with whole numbers. `update_elements` takes `x` and `y` for a stroke and moves all its points by the difference to that rounded box, so that the strokes of a drawing moved by the same amount keep their exact places relative to each other. `w` and `h` are refused for a stroke: to change the size the drawing is drawn again.

## The answer of the tool

`drawn`: the drawing as one entry as `read_board` gives it (a single stroke as itself), `strokes` with the number drawn in this call, and `canvas` or `box` with the place and size on the board. The panel counts the strokes of the step, and the drawing is what "it" means in the next request.

## What is left out

- Filled areas: the pen has none. The instructions tell the model to draw outlines and to shade with highlighter strokes.
- Drawing on a sticky note so that the ink stays on it (`note` of a stroke): a follow-up if wanted.
- Strokes that appear one after the other as if drawn by hand: all strokes of a call arrive at once.
- The model does not see its drawing; quality depends on the model that the board's key reaches.
