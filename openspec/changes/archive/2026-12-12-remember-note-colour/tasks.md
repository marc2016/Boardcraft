## 1. Remember the colour

- [x] 1.1 Add `frontend/src/whiteboard/noteStyle.ts` with `NOTE_STYLE_KEY`, `readNoteStyle()` and `storeNoteStyle()`, guarded like `penStyle.ts`
- [x] 1.2 `BoardStore.noteColor` starts from `readNoteStyle().color`; `setNoteColor` stores it
- [x] 1.3 Check that a drag out of the flyout sets the colour through `setNoteColor`

## 2. Tests

- [x] 2.1 Unit tests for `noteStyle.ts`: missing, broken and unknown values fall back to yellow; a stored colour is read back
- [x] 2.2 e2e: choose pink, reload, the flyout shows pink and a placed note is pink; another board uses it too
- [x] 2.3 Run lint, type check, unit tests and the affected e2e specs
