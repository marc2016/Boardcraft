# Design

## Context

Every place function in `frontend/src/whiteboard/actions.ts` (`placeNote`, `placeShape`, `placeIcon`, `placeEmoji`, …) ends with `store.select([id])` and `store.setTool('select')`. The flyouts render only while their tool is chosen (`store.tool === 'note' && flyout` in `Toolbar.tsx`), so switching to select is what closes them. The same functions serve both the click on the board (`Canvas.tsx`) and the drop from a flyout (`Toolbar.tsx`, `emojiSource.tsx`, `iconSource.tsx`, through `useDragOut`).

Since #106 pressing the chosen tool again folds its flyout (`folded` state in `Toolbar.tsx`), and choosing a tool unfolds it. Escape on the board returns to select; in the picker it calls `onClose`, which also chooses select.

## Goals / Non-Goals

**Goals:**
- Dragging out of a flyout keeps the tool and with it the flyout.
- The ways to close stay the ones that exist: tool pressed again, other tool, Escape.

**Non-Goals:**
- Changing the click/tap placing on the board (it still switches back to select).
- The pen flyout (nothing is dragged out of it) and tools without a flyout.
- A pin or "keep open" toggle.

## Decisions

- **An option on the place functions instead of new functions.** The place functions get an optional `{ keepTool: true }` (or a `how: 'drag' | 'click'`) argument; with it they neither select the new element nor switch the tool. The drop handlers pass it, the canvas does not. Alternative: undo the tool change in the drop handler (`setTool(previous)` after placing) — rejected, because it would reset the `folded`/`foldedFor` state and remount the picker, losing its search, tab and scroll position.
- **The dragged element is not selected.** Selecting it would show the selection bar while the tool is still chosen and the next click on the board would place an element instead of acting on the selection. The previous selection is cleared, so the board shows what is current. Alternative: select it anyway — rejected for that clash.
- **The picker keeps its state.** Because the tool does not change, `GlyphPicker` is not remounted; search, tab, scroll and colour/skin tone stay as they were. Recently used emoji and icons are still recorded (`usedIcon`, `usedEmoji`); the "recent" row may reorder, which is acceptable.
- **Touch: no fling after a drag.** `useDragOut` works on pointer events and already serves touch (#38). But a finger that lets go while still moving makes the browser start a fling, and with the choice still in its flyout the next tap (on the tool, to close it) was spent on stopping that fling and pressed nothing. `useDragOut` therefore cancels `touchmove` on its element with a non-passive listener (React listens passively), so no fling starts; a tap without moving still chooses as before.

## Risks / Trade-offs

- [A user expects the old behaviour and starts clicking on the board after a drag, placing an element instead of selecting] → The tool stays visibly marked and its flyout open; a click places exactly one element and then returns to select, so at most one extra element is placed and undo removes it.
- [The open flyout covers part of the board on a phone] → It is closed with one tap on the tool, and the existing rule that flyouts cover no island is unchanged.
