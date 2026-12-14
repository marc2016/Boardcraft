# Format the text in shapes

Issue: #296

## Why

The text in a shape is always centred both ways, set in the app's one typeface at one
size, and plain. People who use shapes for headings, labels or flow charts want to place
the text in the shape, pick a font that fits, and stress words with bold, italic or
underline.

## What Changes

- A shape's text gets a format for its whole label: horizontal alignment (left, centre,
  right), vertical alignment (top, middle, bottom), a font (sans-serif, serif, monospace,
  handwriting), a size (S, M, L, XL), bold, italic, underline and strikethrough.
- A new "Text format" button in the selection bar of shapes opens a panel with these
  options. It sets them for every selected shape at once, as one step for undo.
- Ctrl/Cmd+B, I and U toggle bold, italic and underline of the selected shapes, and of
  the shape whose text is being typed.
- The field in which the text is typed shows the same format, so that nothing jumps.
- The three new fonts are shipped with the app (open licence) and embedded in exported
  images, previews and PDFs.
- The server checks the new fields; shapes without them look as before.
- All new texts in the eight languages.

Out of scope: formatting single words (rich text); the same options for sticky notes
and free text, which can follow as their own issue.

## Capabilities

### New Capabilities

- `shape-text-format`: the format of the text in a shape, how it is set, shown, typed,
  synced, stored and exported.
