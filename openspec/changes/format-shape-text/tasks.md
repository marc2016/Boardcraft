## 1. Model and server

- [ ] 1.1 Add the format fields and their defaults to `ShapeData` and a helper that reads a shape's text style
- [ ] 1.2 Check and keep the fields in `ElementCheck.shape`, with backend tests

## 2. Fonts and layout

- [ ] 2.1 Ship Source Serif 4, JetBrains Mono and Caveat; load a face on demand (`fonts.ts`)
- [ ] 2.2 Measure and wrap text per face; lay out shape text with its size and alignment
- [ ] 2.3 Draw alignment, font, weight, italic, underline and strikethrough in `Lines`
- [ ] 2.4 Give the typing field the same format and position
- [ ] 2.5 Embed the used faces in exported images, previews and PDFs

## 3. Interface

- [ ] 3.1 Actions that set each part of the format for the selected shapes, growing them to fit
- [ ] 3.2 "Text format" button and panel in the selection bar
- [ ] 3.3 Ctrl/Cmd+B/I/U on the board and while typing
- [ ] 3.4 Texts in all eight languages

## 4. Checks

- [ ] 4.1 Unit tests for layout and actions
- [ ] 4.2 Browser test: format a shape, see it drawn, typed and kept after reload
- [ ] 4.3 Screenshots on desktop and phone, in German
