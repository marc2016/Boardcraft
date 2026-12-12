# Design

## Context

`BoardStore.noteColor` starts at `'yellow'` and is set by `setNoteColor` from the flyout (`Toolbar.tsx`). The pen keeps its choice with `penStyle.ts` (`readPenStyle`/`storePenStyle`, JSON in `localStorage`, every read guarded).

## Decisions

- **One stored object for the note, `boardcraft.board.note`:** `{ "color": "pink" }`. An object instead of a bare string, because #94 adds the remembered size of new notes to it; then both stay one choice "how my next note looks".
- **Same shape as `penStyle.ts`:** `readNoteStyle()` checks the colour against `NOTE_COLORS` and falls back to yellow; `storeNoteStyle()` swallows storage errors (private mode, full storage), so the choice then holds until the page is closed.
- **Stored when the store changes it:** `setNoteColor` stores; every path that sets the colour (click in the flyout, drag out of the flyout, keyboard in the flyout) goes through it, so nothing else changes.
- **Not per board, not per account:** like the pen, the device decides. A second tab picks it up at its next board load; no live sync between tabs.

## Risks

- A stored colour that a later version drops would be read as yellow, not as an error.
