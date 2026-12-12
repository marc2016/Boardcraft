# Proposal

Issue: #47

## Why

A shape can only be filled with a pale tint of its outline colour, and there are just seven of them. People who use rectangles, ellipses and diamonds to group things, mark areas or colour-code a diagram need more colours that can be told apart. They also need fills they can see through, so that a coloured area can lie over other elements without hiding them.

## What Changes

- **A palette of 15 colours for shapes.** Rectangle, ellipse and diamond get their colour from a palette of 15 clearly different colours: black, grey, white, red, orange, yellow, brown, lime, green, teal, cyan, blue, purple, magenta and pink. Choosing a colour sets the background of the shape and its outline together. The outline is a darker shade of the same colour.
- **No fill.** The palette has a field "No fill". It takes the background away and keeps the outline in its colour. It replaces the "Filled" button in the bar at the selection.
- **Opacity in five steps.** Under the palette, a slider sets how opaque the background is: 20 %, 40 %, 60 %, 80 % or 100 %. It moves in steps only and works with the pointer and the keyboard. What lies beneath a shape shows through its background.
- **Text stays readable.** The text in a shape is written dark, or white on a dark background, whichever reads better on the background at its opacity.
- **Connected copies take it along.** A connected copy from a docking point has the colour, the fill and the opacity of its source.
- **Stored with the element.** A shape keeps its opacity. The server accepts the 15 colours for shapes and the five steps, and refuses anything else. Shapes stored before this change keep their outline colour. A filled one gets 20 % opacity, which looks almost the same as the pale tint it had.

### Assumptions (settled by the author, not confirmed by the owner)

- **The palette is offered when only shapes are selected.** A selection that mixes shapes with lines, strokes or text keeps the seven colours it has today. The shapes take the chosen colour and keep their fill and opacity.
- **Choosing a colour turns the fill on.** An unfilled shape becomes filled with the chosen colour at its opacity. A new shape starts without fill and at 100 % opacity, so the first colour chosen shows at full strength.
- **The slider is disabled while "No fill" is chosen** for all selected shapes. If the selected shapes have different opacities, it shows the highest of them and moving it sets them all to the new step.
- **One choice, one step.** Each colour, "No fill" and each slider gesture is one step for undo, even if the slider is dragged across several steps.
- **The seven existing colours keep their outline.** Black, grey, red, orange, green, blue and purple draw the same outline on a shape as on a line or a stroke. Only their background colour is new.

### Not part of this change

- More colours for lines, strokes, text and sticky notes.
- A colour for new shapes chosen in the shape flyout, and remembering the last colour or opacity on the device.
- Free colour choice (colour picker or hex code), and a separate colour for outline and background.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: shapes get a palette of 15 colours with a background and an outline, "No fill", an opacity in five steps and readable text on every background; connected copies take the opacity along; the server checks the colours and the opacity of a shape.
- `board-screen`: the bar at the selection offers the palette with the opacity slider for shapes instead of the "Filled" button.

## Impact

- **Web app**: `model.ts` (the shape palette with outline and background per colour, the opacity of a shape and its value for shapes stored before), `ElementView.tsx` (fill with opacity, text colour per background, also in exported images and previews), `TextEditor.tsx` (the same text colour while typing), `SelectionBar.tsx` and `actions.ts` (the palette, "No fill" and the slider instead of "Filled"), and two new UI parts, a popover and a slider, built on the `radix-ui` package that is already a dependency.
- **Server**: `ElementCheck` accepts the 15 colours on shapes and the opacity in five steps, and stores 20 % for shapes sent without one. There is no migration, because elements are stored as JSON.
- **Tests**: unit tests for the palette (contrast of the text at every step, colours told apart), the model and the actions; component tests for the bar at the selection; end-to-end tests for colouring a shape and for contrast; server tests for the check. Tests that use the "Filled" button or a filled shape as a dark background change.
- **Compatibility**: shapes stored before keep their outline and get a background that looks almost the same as before, but can now be seen through. The web app and the server are delivered together, so no old client has to be served.
