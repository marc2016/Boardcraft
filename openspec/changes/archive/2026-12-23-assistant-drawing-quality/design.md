# Design

## Filled strokes

`fill` and `fillOpacity` on a `pen` element, optional as `highlight` is. The colours are those of shapes (white, grey, ink, red, orange, yellow, brown, lime, green, teal, cyan, blue, purple, magenta, pink) with the background tone a shape of that colour has, so a filled stroke and a shape of the same colour match, and drawings get yellow, brown and pink, which the pen's seven line colours lack. The opacity steps are those of shapes; without one a fill is opaque.

The app draws the stroke's path closed for the fill and open for the line, the fill first. A point inside the filled area hits the stroke, so a click on the area selects it. A stroke with pressure has no fill (the server drops the field): such strokes come from a stylus, never from the tool. The eraser cuts a stroke into pieces; a piece of a filled stroke would fill its own, different area, so pieces carry no fill. Erasing at a filled area therefore removes its fill; undo brings it back.

The pen tool gets no button for fills here: this change is about what the assistant draws. A person can fill their own strokes once the toolbar offers it (follow-up).

## Labels

A label is `{text, x, y, size, color, anchor}` in the coordinates of the paths. The server makes a `text` element: its width is the estimated width of its longest line (`TextEstimate`, as for sticky notes) plus a margin, so the browser does not wrap it; `anchor` start, middle or end says which point of the words lies at x horizontally; vertically the point is the middle of the words. The box of the text is a seventh wider than the estimate, because the app measures the real font. Sizes are those of free text (s 16, m 24, l 36 board units), which are not scaled with `w`: text stays readable. Up to 100 labels per call, 200 characters each.

Labels belong to the drawing's group. Without `canvas` they count for the box that is placed. `move_drawing` moves the texts of the group with the strokes. `read_board` keeps listing them as texts, with their group.

After placing, the server holds each label's box against the points of the call's unfilled strokes and against the other labels, and names in `covered` the labels that lie on a line or on another label, with their boxes. Highlighter strokes do not count. It does not move them itself: where a label may go is a question of the picture.

## A look at the result (`look_at_board`)

`BoardSketch` draws the elements of an area with Java 2D into a PNG of at most 1,024 pixels on its longer side, with rulers and a faint grid that count in board units or, when the model gives the width of its canvas, in the units of its paths: pen strokes as the app draws them (smoothed, fills, highlighter), lines and arrows straight from end to end, sticky notes and shapes as their forms with their text, free texts at their size, everything else as a grey box with its type. It is a sketch for checking a layout, not the app's rendering: fonts differ and special elements are boxes. The picture goes to the model as the images of `view_images` do, counts towards the eight pictures of a request, and is kept nowhere.

The tool exists only in the panel and only for models that read pictures. Over MCP a client has its own ways to look. The panel shows the step as "Looked at the drawing".

The instructions: after a drawing of more than a few strokes, look once at its canvas; fix what is wrong (labels on lines, strokes beside what they belong to, parts that collide) by deleting and redrawing those strokes or moving the labels; look at most twice per request.

The server image is `eclipse-temurin:25-jre`, which has fontconfig and the DejaVu fonts; if text cannot be drawn on a server, the sketch leaves the words out and draws the rest.

## Not in this change

- Fills in the pen tool of the app.

## Pointers to a drawing

In Marc's answer the link read "Grundriss anzeigen." as a sentence of its own. The instructions now ask for the pointer on the words that name the thing, and a pointer with the id of a drawing leads to the elements of that group in the panel; before, such a pointer was plain words.
