# Tear notes off a pad

Issue: #172

## Why

In a workshop people grab a fresh Post-it from the pad on the table. On a board they pick the note tool and click, which is a step away from the work and easy to miss for guests and first-timers. A pad on the board, from which a drag tears off a new note of its colour, is the familiar gesture and puts note colours where the group works. It was split off from the stacks change (#41).

## What Changes

- A new element, the note pad: a sticky note with sheets below it and a glued strip on top, in one of the six note colours. The tool "Note pad" (shortcut B) places one, like a sticky note.
- Dragging from the pad's sheet tears off a new, empty note of the pad's colour and size, which follows the pointer and lies where it is let go; it starts in edit mode. The pad stays where it is. Dropped on a note, the new note goes onto that note's stack.
- The pad itself is moved by its glued strip, by arrow keys, or together with other selected elements. A click selects it; its colour is changed like a note's, and every note torn off later has the new colour.
- "Tear off a note" in the selection bar and menu, and Enter on a selected pad, put a new note beside the pad and start editing it, for keyboard and screen reader users.
- A locked pad still gives notes, but cannot be moved, changed or deleted. Viewers cannot tear notes off.
- Tearing a note off is one step that undo reverts, shared live like every new note.

## Capabilities

### New Capabilities

- `note-pads`: the pad element, tearing notes off it, moving and changing it.

### Modified Capabilities

## Impact

Frontend: new element type `pad` in `model.ts`, drawing in `ElementView`, the tear-off drag in `Canvas`, tool in `toolbarLayout.ts`, selection bar and menu, geometry and keys. Server: `ElementCheck` accepts `pad` (box and note colour, lockable, groupable, not rotated), board files keep it. No migration: elements are stored as JSON.
