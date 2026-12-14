## 1. Model and server

- [x] 1.1 Add the format fields and their defaults to `ShapeData` and a helper that reads a shape's text style
- [x] 1.2 Check and keep the fields in `ElementCheck.shape`, with backend tests

## 2. Fonts and layout

- [x] 2.1 Ship Source Serif 4, JetBrains Mono and Caveat; load a face on demand (`fonts.ts`)
- [x] 2.2 Measure and wrap text per face; lay out shape text with its size and alignment
- [x] 2.3 Draw alignment, font, weight, italic, underline and strikethrough in `Lines`
- [x] 2.4 Give the typing field the same format and position
- [x] 2.5 Embed the used faces in exported images, previews and PDFs

## 3. Interface

- [x] 3.1 Actions that set each part of the format for the selected shapes, growing them to fit
- [x] 3.2 "Text format" button and panel in the selection bar
- [x] 3.3 Ctrl/Cmd+B/I/U on the board and while typing
- [x] 3.4 Texts in all eight languages

## 4. Checks

- [x] 4.1 Unit tests for layout and actions
- [x] 4.2 Browser test: format a shape, see it drawn, typed and kept after reload
- [x] 4.3 Screenshots on desktop and phone, in German
