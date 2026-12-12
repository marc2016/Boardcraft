# Proposal

Issue: #66

## Why

People want to mark notes, build small diagrams and explain flows with pictograms, and today a board only knows notes, shapes, text, strokes and lines. The app already uses the Material Design Icons (`@mdi/js`, Apache-2.0) for its own controls, so the same set of more than 7,000 icons can be offered on the board. An icon is only useful in a diagram if it can carry meaning by colour too, so icons must be colourable with the colours the board already uses.

## What Changes

- **A new element: the icon.** An icon is a square element that shows one Material Design Icon. It can be selected, moved, resized (always keeping its square proportions), duplicated, ordered, deleted and undone like any other element, and it is shown to everybody on the board at once.
- **Icons can be coloured.** An icon takes one of the 15 colours of the shape palette: black, grey, white, red, orange, yellow, brown, lime, green, teal, cyan, blue, purple, magenta and pink. Black, grey, red, orange, green, blue and purple are drawn in exactly the colour of a line or a text of that name; the other colours in the darker tone of the shape palette, so that they read on the white board; white is pure white, for icons on dark shapes. New icons are black, or in the colour chosen last on the device.
- **Colour in the bar at the selection.** When only icons are selected, "Colour" opens a palette with the 15 colours (without "No fill" and without the opacity slider of shapes). Icons selected together with other elements get the seven colours offered for mixed selections today.
- **The icon tool and its picker.** A new tool "Icon" (key `I`) in the toolbar opens a picker next to the toolbar: a search field (by name, alias and category), the icons used last on the device, categories, and a row with the 15 colours for the next icon. A chosen icon is placed with a click on the board, or dragged from the picker onto the board. The picker works with the keyboard and with a finger, and fits on a phone.
- **Icons take part in arrows.** Icons have the four docking points of notes, shapes and text: arrows dock to them, are drawn from them, and a connected copy of an icon is the same icon in the same colour and size.
- **Stored by name, checked by the server.** An icon stores only its name, colour and box, never the drawing. The server accepts only names of the icon set the app ships and only the 15 colours, and keeps an icon square.
- **Loaded only when needed.** The picker and its search index are loaded the first time the tool is opened; a board loads only the drawings of the icons it shows. Everything is served by the app itself, nothing is fetched from elsewhere.
- **In pictures of the board.** Icons appear in the exported PNG and in the preview on the overview, in their colour (and later in the PDF export of #65, which uses the same picture).
- **Prepared for emoji (#67).** The picker frame and the behaviour of a square, text-free element are built so that the emoji element of #67 can reuse them. Emoji themselves are not part of this change.

### Assumptions (settled by the author, not confirmed by the owner)

- **The colours are those of the shape palette**, as Marc asked for colouring "passend zu den bestehenden Farbpaletten"; no free colour choice. Icons have no opacity and no background.
- **Brand logos are left out of the picker** (category "Brand / Logo", about 240 icons), because they are trademarks of others. Deprecated icons are left out as well. The server still accepts them, so nothing breaks if an icon becomes deprecated later.
- **Search is in English**, the language of the icon names, aliases and categories, as is the app's interface.
- **The tool returns to "Select" after placing an icon**, like notes and shapes. The picker remembers the chosen colour and the last 24 icons on the device.
- **A new icon is 48 × 48 board units**; the smallest is the smallest size of any element.
- **An icon carries no text**; Enter and a double-click do nothing on it.

### Not part of this change

- The emoji element, its picker tab and the emoji picker for reactions (#67).
- Icons inside the text of notes, shapes and text elements.
- Icon sets other than Material Design Icons, uploaded images and SVGs.
- A free colour choice, an outline or a background for icons.
- The PDF export itself (#65).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: a new element type "icon" with its colours, square resizing, docking points and connected copies; a new requirement for how the server checks icon names and colours; icons in the exported image.
- `board-screen`: the toolbar gets the icon tool with its picker; the bar at the selection offers the icon palette.

## Impact

- **Web app**: `model.ts` (element type `icon`, `ICON_COLORS`, colours for icons in `colorsFor`), `geometry.ts` (proportional resize, hit area), `docking.ts` and the line code (icons as elements arrows attach to), `ElementView.tsx` and `BoardPicture.tsx` (drawing an icon, a placeholder for an unknown name), `store.ts` and `Canvas.tsx` (tool `icon`, placing), `Toolbar.tsx` (tool and picker), `SelectionBar.tsx` and `actions.ts` (the icon palette), `keys.ts` (`I`), `picture.ts` (icons loaded before a picture is drawn), a new picker component and an icon loader.
- **Build**: a script that turns `@mdi/svg` (same version as `@mdi/js`, Apache-2.0) into versioned static files: a search index and one small file per icon. New dev dependency `@mdi/svg`; `@mdi/js` stays for the app's own controls.
- **Server**: `ElementCheck` gets the type `icon`, the list of known icon names (a resource generated from the same version) and the 15 colours. No migration: elements are stored as JSON.
- **Licence**: the Apache-2.0 licence of the icon files is delivered with them and named in the README.
- **Tests**: unit tests for the model, resizing, docking and the palette contrast of icon colours; component tests for the picker and the bar; end-to-end tests for placing, colouring, docking and exporting an icon; server tests for the check; a test that the server's name list matches the shipped icon set.
