# Design: format the text in shapes

## Data

`ShapeData` gets optional fields; a missing field is the default, so stored shapes and
older clients keep working and the server stores only what differs:

| Field       | Values                                | Default  |
| ----------- | ------------------------------------- | -------- |
| `align`     | `left`, `center`, `right`             | `center` |
| `valign`    | `top`, `middle`, `bottom`             | `middle` |
| `font`      | `sans`, `serif`, `mono`, `hand`       | `sans`   |
| `textSize`  | `s` 12, `m` 16, `l` 24, `xl` 36 px    | `m`      |
| `bold`, `italic`, `underline`, `strike` | `true` | missing  |

The client removes a field when it is set back to its default. `ElementCheck.shape`
keeps a known value, drops `false` flags and a missing field, and refuses an unknown
value, as it does for other enumerations.

## Fonts

Shipped as `@fontsource-variable` packages under the SIL Open Font Licence: Inter
(sans, already there), Source Serif 4 (serif), JetBrains Mono (mono) and Caveat
(handwriting). Their CSS is imported once; browsers download a face only when text uses
it. Caveat has no italic: the browser slants it.

Text is laid out by hand (`text.ts`), measured with a canvas. Measurements now take a
face (family, weight, italic) as well as the size, and the cache key includes it. A
face that has not loaded yet is measured with a fallback; `useFace` (new `fonts.ts`)
asks `document.fonts.load` for it, forgets the measurements once it is there and lets the
shape draw again.

## Drawing

`textLayout` returns the format of a shape with its lines. `Lines` sets the anchor and x
by the horizontal alignment and the first line by the vertical alignment within the
text area (which stays as today: padding, and less room in ellipses and diamonds).
Underline and strikethrough are drawn as lines of the measured width of each line,
not with CSS `text-decoration`, which Safari draws unreliably on SVG text and which
would not survive into pictures the same way.

A larger size grows the shape to fit its text, as typing does today.

## Typing

The text area over the shape takes the same font, weight, style, decoration, alignment
and size, and its top follows the vertical alignment. Ctrl/Cmd+B/I/U in it toggle the
format of that shape instead of being ignored.

## Interface

The selection bar shows "Text format" (icon `mdiFormatText`) when at least one unlocked
shape is selected. It opens a popover, as the shape palette does:

1. Bold, italic, underline, strikethrough: toggle buttons, pressed when every selected
   shape has the flag.
2. Align left, centre, right, and top, middle, bottom: radio groups.
3. Font: four buttons, each showing "Aa" in its font with the name as label.
4. Size: S, M, L, XL.

Every choice is one step for undo and changes only shapes; other selected elements stay.
Ctrl/Cmd+B/I/U on the board toggle the flag for the selected shapes (on when not every
one has it, off otherwise).

## Pictures and PDF

`embeddedTypeface` takes the store and embeds, besides Inter, the faces that shapes on
the board use, including the italic of Inter, Source Serif and JetBrains Mono when an
italic shape uses them.

## Other ways in

The `.boardcraft` file, history and copy carry the fields as part of the element data.
The MCP server and the Miro import keep creating shapes without a format.
