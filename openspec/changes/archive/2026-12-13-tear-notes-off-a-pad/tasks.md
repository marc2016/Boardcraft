## 1. Model and server

- [x] 1.1 `pad` type in `model.ts` (box, note colour, lockable, groupable), geometry and reading names
- [x] 1.2 `ElementCheck` accepts `pad`; `BoardFiles` keeps it; backend tests

## 2. Board

- [x] 2.1 Draw the pad: sheet, two edges, glued strip, accessible name
- [x] 2.2 Tool "Note pad" (B) in the toolbar, placing a pad
- [x] 2.3 Tear-off drag on the sheet in `Canvas`: new note follows the pointer, one undo step, stack drop, edit mode; strip moves the pad
- [x] 2.4 "Tear off a note" in selection bar and menu, Enter on a selected pad
- [x] 2.5 Colour, resize, lock, copy for pads; no text, reactions or stacking on pads

## 3. Tests

- [x] 3.1 Unit tests for the new note's place and data
- [x] 3.2 Board tests: tear by drag, undo, onto a note, viewer, Enter, strip moves, locked pad
- [x] 3.3 e2e: tear off, onto a stack, move by the strip, undo
