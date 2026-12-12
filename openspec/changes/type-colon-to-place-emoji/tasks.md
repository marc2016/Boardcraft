# Tasks

## 1. Store and keys

- [ ] 1.1 Add `glyphSearch`, `searchEmojiFor(query)` and `lastPointer` to `BoardStore`; `setTool` clears `glyphSearch`; `store.test.ts`.
- [ ] 1.2 Handle `:` in `useBoardKeys` for editors on the board; nothing for viewers or in fields.

## 2. Picker and board

- [ ] 2.1 `PickerFrame` takes `initialQuery` and an `onChosen` called after a choice; `GlyphPicker` places the emoji at the pointer or the middle of the window and gives the focus to the board.
- [ ] 2.2 Remember the pointer in `Canvas.tsx` on move and forget it on leave.

## 3. Tests

- [ ] 3.1 e2e in `emoji.spec.ts`: `:tada` + Enter at the pointer, Escape, viewer, colon in a note.
