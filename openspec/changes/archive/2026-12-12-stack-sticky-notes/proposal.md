# Stack sticky notes

Issue: #41

## Why

Notes that belong together should pile up like a real pad of Post-its, to save room while sorting and brainstorming. Today notes only overlap by their order; nothing knows that they form a pile.

## What Changes

- Dropping a note (or several notes) on another note piles them on it. "Stack" in the selection bar and menu piles the selected notes on the lowest one.
- A stack shows its top note, the edges of up to three notes below it and a badge with how many notes it holds.
- A stack is selected, moved, copied and deleted as one. A second click picks the top note, which can be dragged off the stack.
- "Spread out" (bar) and "Spread into a row / a grid" (menu) lay the notes out side by side; "Take top note" puts the top note beside the stack.
- Shared live and undone per step like every other change.

## Capabilities

### New Capabilities

- `note-stacks`: piling notes into stacks, how a stack shows, acts and is taken apart.

### Modified Capabilities

## Impact

Frontend: new `stacks.ts`, `ElementView` (edges and count), `Canvas` (drop), selection bar and menu, `groups.ts` (stacks are no ordinary group). Server: `ElementCheck` keeps `stacked` on grouped notes. No migration.
