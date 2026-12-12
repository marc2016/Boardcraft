## 1. Server

- [ ] 1.1 `InstanceSettings.noteSize()` (default 144) and `setNoteSize(int)`, key `note_size`
- [ ] 1.2 `AdminController.Settings(Boolean registrationOpen, Integer noteSize)`: partial PUT, 400 outside 96–288 or not a multiple of 24
- [ ] 1.3 `BoardDetails.noteSize` from the instance setting
- [ ] 1.4 Tests: settings round trip, refusal, default, board details carry the size

## 2. Board

- [ ] 2.1 `model.ts`: `DEFAULT_NOTE_SIZE = 144`, `NOTE_SIZE_MIN/MAX/STEP`; `newNote` takes a size
- [ ] 2.2 `noteStyle.ts`: optional `size: { w, h }` with checks; `forgetNoteSize()`
- [ ] 2.3 `BoardStore`: instance note size from the loaded board, `newNoteSize()`, `rememberNoteSize()`
- [ ] 2.4 Every `newNote` caller uses `store.newNoteSize()`
- [ ] 2.5 End of a resize of exactly one note remembers its size
- [ ] 2.6 "Default size" in the bar for selections of only notes, one undo step, forgets the remembered size

## 3. Administration

- [ ] 3.1 `api.ts`: settings with `noteSize`; `BoardDetails.noteSize`
- [ ] 3.2 `AdminPage.tsx`: number field 96–288 step 24 with Save, hint on existing notes

## 4. Checks

- [ ] 4.1 Unit tests for `noteStyle.ts` size and `newNoteSize()`
- [ ] 4.2 e2e: placed note is 144; resize then place uses the new size after reload; "Default size" resets; admin setting changes the size
- [ ] 4.3 Screenshot of notes next to shapes, text and icons at 144 for the look
- [ ] 4.4 Lint, type check, unit tests, affected e2e, backend `mvnw verify`
