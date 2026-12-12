# Design

## Context

`NOTE_SIZE = 168` in `model.ts` is used only by `newNote` in `actions.ts`. All new notes go through `newNote`: `placeNote` (tool, flyout drag), `connectedBlank` for images, timers and to-do lists. Duplicate and the connected copy of a note copy the source's `w`/`h`. Notes use a fixed font size (`ELEMENT_FONT_SIZE`) and grow in height with their text, so a smaller box wraps earlier but stays readable.

Instance settings are key/value rows in `instance_settings`, read by `InstanceSettings` and served by `AdminController` (`Settings(boolean registrationOpen)`). #45 adds `noteStyle.ts` with the stored colour.

## Decisions

- **144 as default:** six grid steps, about a quarter less area, close to the diamond (152). 120 stays the next step if 144 still looks big; the setting makes that a choice per instance.
- **Range 96 to 288, multiples of 24:** below 96 a note holds two short words; above 288 is larger than any other element. Multiples of 24 keep notes on the grid. The server refuses other values with 400; the input uses `min`/`max`/`step`.
- **Partial PUT:** `Settings(Boolean registrationOpen, Integer noteSize)`; null means unchanged. The current admin page sends only `registrationOpen` and keeps working.
- **Value with the board, not with the session:** `BoardDetails.noteSize`. Every board load fetches it, so a member gets a new default at the next board opened without a reload. Viewers get it too but cannot create notes.
- **Remembered size = `{ w, h }`:** a resized note need not be square; new notes take its exact width and height. Stored only when a resize gesture ends on exactly one note (not on several, not for undo/redo or others' changes). Height growth through text is not a resize and is not remembered. Read with checks: positive numbers within 24 to 2000, else ignored.
- **Effective size:** `store.newNoteSize()` returns the remembered size, else a square of the instance size, else 144 when the board did not send one (older server).
- **"Default size" in the bar:** offered when the selection holds only sticky notes. It sets each to the instance size (keeping its top-left corner, then letting text grow it as usual) as one undo step, and forgets the remembered size. It answers the issue's open question with a visible way back, instead of a hidden reset in settings.
- **Admin page:** a number field with a "Save" button in the same section as registration, with a hint "Applies to new notes; existing notes keep their size."

## Risks

- Text that filled a 168 note wraps into a taller 144 note; accepted, the note grows.
- Two tabs on one device: the remembered size is read when a board opens, so a resize in one tab reaches the other at its next board load.
