# Proposal

Issue: #7

## Why

Boards grow into clusters that belong together: a heading with its notes, a little diagram of shapes and arrows, an image with its caption. Today each element has to be picked again every time such a cluster is moved, copied or deleted, and a frame drag easily picks up a neighbour too. Elements also always stand upright, so a board cannot show a tilted label, a note stuck on at an angle or a picture turned the right way. Every common whiteboard offers grouping and rotating, and Boardcraft does not yet.

## What Changes

- **Group and ungroup.** Editors and the owner group the selected elements and ungroup them again: in the bar at the selection, in the selection's context menu, and with Ctrl+G and Ctrl+Shift+G (⌘G and ⌘⇧G on Apple). Grouping and ungrouping are ordinary changes of the elements, shared and undoable.
- **A group acts as one.** A click, a tap, Shift-click and the selection frame pick the whole group. Moving, copying, deleting, locking, colouring and the bin then act on all of its members.
- **Into a group.** A second click on an element of a selected group selects that element alone; further clicks pick other members of the same group, so one element can be changed without ungrouping. A click outside the group leaves it.
- **No nested groups.** Grouping elements that already belong to groups makes one new group of all of them. Topics of mind maps are left out, because their map places them.
- **Rotate.** Notes, shapes, free text, icons, emoji and images can be turned to any angle, with a round handle above the selection. Shift turns in steps of 15°; near upright, right and upside down it snaps. A selection of several elements turns around its centre: rotatable elements turn and move, strokes and free line ends turn with them. The context menu offers "Rotate 90°" and "Straighten".
- **Rotated elements keep working.** Hitting, selecting with the frame, resizing at their own handles, text editing, docking points and attached lines, the ink of a note, pictures and previews of the board all follow the angle.
- **Server.** The server keeps `group` (an id) on every type and `rotation` (degrees) on the rotatable types and passes them on. No new message and no migration.

## Capabilities

### New Capabilities

- `element-groups`: grouping and ungrouping, how groups are selected and entered, what acts on a group, copies, locks and how the group is stored.
- `element-rotation`: which elements turn, the rotation handle and its steps, turning several elements, what follows the angle, and how it is stored.

### Modified Capabilities

None. The existing capabilities stay as they are for ungrouped, upright elements; the new capabilities state what changes for grouped and rotated ones.

## Impact

- Browser: `model.ts` (fields and helpers), new `groups.ts` and `rotation.ts`, `geometry.ts` (bounds, hitting, outline, docking and resizing of rotated boxes), `actions.ts` (group, ungroup, rotate, copies), `Canvas.tsx` (picking, rotation handle, rotated frame and handles), `ElementView.tsx` and `TextEditor.tsx` (drawing turned), `SelectionBar.tsx`, `SelectionMenu.tsx`, `keys.ts`.
- Server: `ElementCheck.java` keeps the two fields; tests.
- Related: locking (#28), multiple selection (#74), touch (#38) and lines with labels (#137) are merged and are taken into account. Stacks of notes (#41) can build on groups later.
