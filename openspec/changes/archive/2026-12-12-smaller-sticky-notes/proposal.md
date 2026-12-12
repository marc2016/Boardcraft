# Proposal

Issue: #94

## Why

A new sticky note is a square of 168 × 168 board units (`NOTE_SIZE`), bigger than a new rectangle (176 × 104) or diamond (152 × 152). Next to the other elements notes look clumsy and take much room. Slightly smaller notes look more balanced. Different instances and people prefer different sizes, so administrators set the default, and each person's last resize is remembered.

## What Changes

- **Smaller default:** new notes are 144 × 144 (six steps of the 24-unit grid instead of seven) until an administrator changes it. Existing notes keep their size.
- **Instance setting:** the administration page gets "Size of new sticky notes" next to opening and closing registration: 96 to 288 board units in steps of 24, stored with the other instance settings (`instance_settings`, key `note_size`, no migration). `GET/PUT /api/admin/settings` carries it; a `PUT` changes only the fields it names. The value comes with the board (`GET /api/boards/{id}`), so a change applies the next time a board is opened, without reloading the app.
- **Remembered last size:** when someone resizes a single sticky note, new notes on that device are made in that size from then on, on every board, until another note is resized. It is kept in the stored note style of #45 (`boardcraft.board.note`, `{ color, size }`). The remembered size wins over the instance default.
- **Back to the default:** the bar at the selection offers "Default size" when only sticky notes are selected. It sets them to the instance default and forgets the remembered size, so that new notes follow the instance again.
- **Where new notes come from:** the tool (click, drag out of the flyout, key) and the connected note of an image, a timer or a to-do list use the remembered or default size. Duplicating and the connected copy of a note keep the size of the note they copy, as today.
- **Text:** the font size of notes stays the same; a short note still reads at 100 %, and a note still grows when its text needs more room.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `administration`: a new requirement for the size of new sticky notes.
- `whiteboard-canvas`: a new requirement for the size new sticky notes get, and its remembering.
- `board-screen`: "Default size" in the bar at the selection.

## Impact

- Backend: `InstanceSettings` (`noteSize`, default 144), `AdminController.Settings` with optional fields and validation, `BoardViews.BoardDetails.noteSize`. No migration.
- Frontend: `model.ts` (`DEFAULT_NOTE_SIZE`, range), `noteStyle.ts` (size), `BoardStore` (instance size from the board, remembered size), `actions.ts` (`newNote` takes the size), `Canvas.tsx` (resize end remembers), `SelectionBar`, `AdminPage.tsx`, `api.ts`.
- Builds on #45 (`remember-note-colour`), which must be merged first.
- #112 (folded corner, PR 115) draws notes differently; both touch only different parts of the note, but its corner should still look right at 96.
