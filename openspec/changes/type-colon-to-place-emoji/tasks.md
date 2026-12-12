# Tasks

## 1. Store and keys

- [x] 1.1 Add `glyphSearch`, `searchEmojiFor(query)` and `lastPointer` to `BoardStore`; `setTool` clears `glyphSearch`; `store.test.ts`.
- [x] 1.2 Handle `:` in `useBoardKeys` for editors on the board; nothing for viewers or in fields.

## 2. Picker and board

- [x] 2.1 `PickerFrame` takes `initialQuery` and an `onChosen` called after a choice; `GlyphPicker` places the emoji at the pointer or the middle of the window and gives the focus to the board.
- [x] 2.2 Remember the pointer in `Canvas.tsx` on move.

## 3. Tests

- [x] 3.1 e2e in `emoji.spec.ts`: `:tada` + Enter at the pointer, Escape, viewer, colon in a note.
