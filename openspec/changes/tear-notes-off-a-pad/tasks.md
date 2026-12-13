## 1. Model and server

- [ ] 1.1 `pad` type in `model.ts` (box, note colour, lockable, groupable), geometry and reading names
- [ ] 1.2 `ElementCheck` accepts `pad`; `BoardFiles` keeps it; backend tests

## 2. Board

- [ ] 2.1 Draw the pad: sheet, two edges, glued strip, accessible name
- [ ] 2.2 Tool "Note pad" (B) in the toolbar, placing a pad
- [ ] 2.3 Tear-off drag on the sheet in `Canvas`: new note follows the pointer, one undo step, stack drop, edit mode; strip moves the pad
- [ ] 2.4 "Tear off a note" in selection bar and menu, Enter on a selected pad
- [ ] 2.5 Colour, resize, lock, copy for pads; no text, reactions, comments or stacking on pads

## 3. Tests

- [ ] 3.1 Unit tests for the new note's place and data
- [ ] 3.2 Board tests: tear by drag, undo, onto a note, viewer, Enter, strip moves, locked pad
