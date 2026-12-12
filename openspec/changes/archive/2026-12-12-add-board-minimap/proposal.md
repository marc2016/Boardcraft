# Proposal

Issue: #31

## Why

On a large board it is easy to lose track of where one is and where the rest of the content lies. "Show everything" zooms out all the way, but then the place one was working at is gone. A small overview of the whole board, with the part in view marked, gives orientation and a quick way to jump.

## What Changes

- **Minimap button** in the island "History and zoom", a toggle. Its state is kept on the device; it starts off.
- **The minimap** is a small panel next to that island. It shows every element as a small box (sticky notes in their colour, everything else in a neutral tone) and the part of the board in view as a frame. Its extent is everything on the board together with the view.
- **Jumping and dragging:** pressing on the minimap moves the view so that its middle lies at that point, and dragging keeps moving it. The zoom stays.
- **Live:** the minimap follows changes by others and every pan and zoom.
- **Not on phones:** on narrow screens (below 640 px) neither the button nor the minimap is shown, because there is no room.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-screen`: new requirement "Minimap".

## Impact

- Web app only: `whiteboard/Minimap.tsx` (new), `minimap.ts` (the arithmetic), `HistoryIsland.tsx`, `BoardScreen.tsx`, `store.ts` (`minimap` setting kept in `localStorage` under `boardcraft.board.minimap`).
