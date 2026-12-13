# Design

## Reuse

`showEverything(store)` in `actions.ts` already fits the board into the window (with room for the islands, at 100 % at most, the origin for an empty board) and runs on the first look at a board. The button and the key call it; no new geometry.

## Key

`Shift+1` is matched on `event.code === 'Digit1'`, since the character differs by keyboard layout (`!` on US and German layouts). It is handled with the other keys of the board, so it does nothing while typing into a field.

## Layout

Before, the island and the minimap were placed separately with fixed offsets (`bottom-16`, `top-[7.25rem]`), which left only a few pixels between them and let shadows and borders overlap. Now `HistoryIsland` renders a column (`flex-col` at the top, `flex-col-reverse` at the bottom) with a gap of 0.5 rem that holds the island and, when on, the minimap. Both keep `data-island`, so the bin and drag-out still see them.

## Room at the bottom

The new button makes the island about 45 px wider. Measured with the default toolbar (657 px, centred), the island and the toolbar already met at 1200 px before this change; the island now needs the bottom corner only from 1344 px (`ROOM_AT_THE_BOTTOM`), and below that lies at the top as it does on smaller screens. An e2e test checks both sides of that width.
