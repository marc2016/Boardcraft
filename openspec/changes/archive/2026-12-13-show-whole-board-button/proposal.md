# Proposal

Issue: #207

## Why

After scrolling or zooming somewhere far away on a board, there is no quick way back to an overview of everything. The board already shows everything when it is first opened, but that is not offered afterwards. Also, the minimap lies slightly over the island "History and zoom".

## What Changes

- **"Show everything" button** in the island "History and zoom", next to the minimap toggle. It zooms and moves the view so that every element of the board is in view, at 100 % at most: the same view the board opens with.
- **Shift+1** does the same from the keyboard, as in other whiteboards.
- The button is shown on phones as well; only the minimap toggle stays hidden there.
- **Room at the bottom:** the island lies in the bottom corner next to the toolbar only from 1344 px wide (was 1200 px, where the two already touched); below it lies at the top.
- **Minimap layout:** the minimap and the island are stacked in one column with a gap, so they can no longer lie on each other, whether the island is at the top or the bottom.
- The new text is translated into all eight languages.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-screen`: new requirements "Showing everything" and "Minimap apart from the island".

## Impact

- `frontend/src/whiteboard/HistoryIsland.tsx`, `Minimap.tsx`, `BoardScreen.tsx`, `keys.ts`
- `frontend/src/i18n/*.ts` (one new text)
- e2e `minimap.spec.ts`
