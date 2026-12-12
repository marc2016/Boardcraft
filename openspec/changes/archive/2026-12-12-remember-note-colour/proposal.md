# Proposal

Issue: #45

## Why

The colour chosen in the flyout of the sticky note lives only in the open board (`store.noteColor`, starting at yellow). It is lost when the page is reloaded or another board is opened, so someone who always writes on pink notes picks pink again on every board. The pen, the form of new lines, the icon colour and the snapping switches are already kept on the device; the note colour should be too.

## What Changes

- The colour of the next sticky note is kept on the device (in `localStorage`, key `boardcraft.board.note`), like the pen. It applies on every board and survives a reload.
- It is taken from the flyout of the sticky note: choosing a colour there, or dragging one out onto the board, makes it the colour of the next note.
- Before any choice, and when the stored value is missing or broken, notes start yellow as today.
- The connected copy of an image, a timer or a to-do list, which is a sticky note, uses the remembered colour as it does with the colour chosen in the open board today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-screen`: a new requirement that the colour of the next sticky note is kept on the device.

## Impact

- Frontend only: a small `noteStyle.ts` next to `penStyle.ts`, and `BoardStore` reads and stores the colour. No server change, no migration.
- Issue #94 (smaller notes) keeps the remembered note size in the same stored value later.
