# Design

## Context

Elements are plain objects with a `data` record that the server checks field by field (`ElementCheck`). Selection lives in `BoardStore.selection`; `Canvas.tsx` turns presses into gestures (`move`, `resize`, `marquee`, …). Every geometric question goes through `geometry.ts`, mostly through `boundsOf`, which today is the element's own upright box. Locks (#28) are a flag in `data` with a guard in `store.set`.

## Goals / Non-Goals

**Goals:** groups that select, move, copy, lock and delete as one, with a way into them; rotation of the box-like elements at any angle, with everything else on the board still working around rotated elements.

**Non-Goals:** nested groups; named groups or a layer list; rotating videos, timers, to-do lists, parking lots, inboxes, topics and lines themselves; skewing.

## Decisions

### Groups are a field, not an element

`data.group` holds a random id shared by the members. There is no group element: nothing to keep in step, undo and sync need nothing new, and a member that is deleted simply leaves. A "group" of one member acts as an ungrouped element. Alternative considered: a container element with member ids; rejected because every change of membership would touch two elements and could conflict between two people.

### Flat groups

Grouping elements from several groups gives all of them one new id. Nesting would need a stack of ids and a rule for each click; flat groups cover the request and keep picking predictable.

### Picking

`pickFor(store, id, adding)` in `groups.ts` decides what a press selects:

- The selection lies inside the group but is not the whole group (the group is *open*): the pressed member alone, or with Shift that member toggled.
- Otherwise: the whole group, or with Shift the whole group toggled.

The existing `collapse` of the move gesture (a press without drag on one of several selected elements keeps only that one) already gives "a second click opens the group". The frame selects whole groups of everything it touches. "Select all" is unchanged.

Locked members: grouping, ungrouping and joining leave locked elements out, because the lock guard refuses any other change. A click on a locked member selects the whole group, so a locked group can be unlocked as a whole.

### Copies

`duplicateSelection` and `connectedCopy` give the copies new group ids, one per original group, so that a copied group is a group of its own.

### Rotation is degrees in data, around the centre

`data.rotation` in degrees, clockwise, in [0, 360), missing when 0, on note, shape, text, icon, emoji and image. These are drawn with `transform="rotate(a cx cy)"` around the centre of their upright box. The upright box stays as `x, y, w, h`, so every existing size rule still applies.

`frameOf(element)` returns the upright box and `rotationOf(element)` the angle. `boundsOf` returns the box around the turned corners, so the frame selection, snapping, culling, the bin and pictures keep using bounds unchanged. `hits`, `outlinePoint`, `dockPoint` and `facingSide` turn the point into the element's own frame first and the result back.

Elbow routes need a side that faces along an axis: for a rotated element the route uses the docking point of the turned side and the axis direction closest to the side's turned normal.

### The ink of a note

Strokes keep board coordinates. When a note turns, its strokes turn with it (as they move with it), and the clip of the note's paper is drawn turned. So strokes never need to know the angle.

### Turning a selection

Rotating by Δ around the centre c of the selection bounds: each rotatable element's centre turns around c and its angle grows by Δ; strokes turn every point; lines turn their free ends (attached ends follow their elements). The handle is offered when nothing in the selection is locked and everything is rotatable, a stroke or a line, with at least one that is not a line. The gesture keeps the originals and applies the total angle each frame, like resize.

Steps: Shift rounds to 15°. Without Shift, an angle within 4° of a multiple of 90° snaps to it.

### Resizing rotated elements

One rotated element alone shows its handles on its turned frame. The pointer is turned into the element's frame, the upright box is resized there as today (proportions, minimum sizes), and the box is shifted so that the handle across stays where it was on the board.

Several elements of which at least one is rotated: only the corner handles, always in proportion, so that each element keeps its shape and only its centre and size change.

### Typing

The text field over a note, shape or text gets the same CSS rotation around its centre.

### Server

`ElementCheck.check` keeps `group` when it is a UUID string on every type, and `rotation` when it is a finite number on the rotatable types, reduced to [0, 360) and dropped when 0. Anything else is dropped, as with `locked`.

## Risks / Trade-offs

- Many places use `boundsOf` for the element's own box: each use is checked and changed to `frameOf` where the upright box is meant (resizing, the text layout, the lock badge stays on the bounds).
- Two people working on the same group can end with a member in one group on one side and a new group on the other: last write wins per element, as for every field.
- Elbow lines from rotated elements are approximate by design; straight and curved lines meet the turned outline exactly.
