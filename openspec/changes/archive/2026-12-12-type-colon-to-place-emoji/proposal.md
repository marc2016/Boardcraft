# Proposal

Issue: #101

## Why

Placing an emoji takes several steps today: choose the tool "Emoji and icons", type a search, choose the emoji and click on the board. People who know the name of an emoji from chat apps type `:tada:` there without thinking. The picker already understands shortcodes (`:+1`), so the board can offer the same short way: type `:` and the name, press Enter, and the emoji lies at the pointer.

## What Changes

- **A colon opens the emoji search.** Typing `:` on the board (the board or the page has the focus, nothing is being edited, no modifier other than Shift) chooses the tool "Emoji and icons", shows the emoji tab and puts `:` into its search field, which has the focus. The next letters go into the search.
- **Enter places the first match at the pointer.** While the search was opened with the colon, Enter (or a click on an emoji) places the marked emoji where the pointer was last on the board, or in the middle of the window when the pointer has not been on the board, selects it and puts the tool down again. The focus goes back to the board.
- **Escape gives up.** Escape closes the picker as before and nothing is placed.
- **Only for editors.** Viewers get nothing for the colon.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-screen`: a new requirement "Typing a colon searches emoji" next to "Searching emoji".

## Impact

- Frontend only: `keys.ts` (the colon), `store.ts` (the search the picker opens with and where the pointer was last), `GlyphPicker.tsx` (start with the search, place on Enter), `Canvas.tsx` (remember the pointer). No server change, no migration.
