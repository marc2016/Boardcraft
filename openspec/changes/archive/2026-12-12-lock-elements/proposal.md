# Proposal

Issue: #28

## Why

On a busy board, a drag that misses its target moves the agenda, the background image or the frame of a template, and nobody notices until much later. Facilitators need to fix such elements in place, so that people can work around them without disturbing them. Every common whiteboard offers this, and Boardcraft does not yet.

## What Changes

- **Lock and unlock.** Editors and the owner can lock the selected elements and unlock them again: in the bar at the selection, in the selection's context menu, and with Ctrl+Shift+L (⌘⇧L on Apple). Locking and unlocking are ordinary changes of the elements, shared with everybody and undoable.
- **What a lock stops.** A locked element cannot be moved, resized, retyped, recoloured, reordered, aligned, nudged, drawn on, dropped into the bin or deleted, by anybody, until it is unlocked.
- **What still works.** A locked element can be selected with a click, so that it can be unlocked. Reactions on a locked note, the controls of a locked timer, ticking entries of a locked to-do list, parking in a locked parking lot, and lines and connected copies started from its docking points keep working, because they do not change the element itself.
- **It stays out of the way.** Dragging that starts on a locked element draws a selection frame, as on the empty board. The frame and "Select all" leave locked elements out, so that a locked background does not get picked up with everything else.
- **It shows.** A selected or hovered locked element shows a small lock and no resize handles; the bar offers only what still applies.
- **Copies are unlocked.** Duplicates and connected copies of a locked element start unlocked. Templates and boards made from them keep their locks.
- **Server.** The server keeps the flag `locked` on every element type and passes it on. It does not refuse changes to locked elements: the lock guards against accidents, not against people who may edit.

## Capabilities

### New Capabilities

- `element-locking`: locking and unlocking elements, what a lock stops and what it leaves possible, how locked elements are selected and shown, copies, undo, and how the flag is stored.

### Modified Capabilities

None. The behaviour of the existing capabilities stays as it is for unlocked elements; the new capability states the exceptions for locked ones.

## Impact

- Browser: `model.ts` (flag on every element's data), `store.ts` (a guard in `set` and in undo and redo), `actions.ts` (lock action, locked elements left out of selection actions), `Canvas.tsx` (pressing and dragging, frame selection, handles), `SelectionBar.tsx`, `SelectionMenu.tsx`, `keys.ts`, `ElementView.tsx` (lock badge), `mindmapActions.ts`.
- Server: `ElementCheck.java` keeps `locked: true` for every type; no new message and no migration.
- Related: #89 changes how drags are sent; both touch dragging in `Canvas.tsx` and `sync.ts`, but neither depends on the other.
