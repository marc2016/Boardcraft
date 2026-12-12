# Design

## Context

Every element is a plain object `{ id, type, z, version, data }`. The server stores `data` as JSON after `ElementCheck` has kept only the fields known for the type. In the browser, every change goes through `BoardStore.set` and `remove` inside a step, and the actions in `actions.ts`, `mindmapActions.ts` and `Canvas.tsx` decide what to change. Reactions, element timers, to-do entries and parking are separate messages that do not rewrite the element. Editors and the owner may change a board, viewers may not (`store.canEdit`).

## Goals / Non-Goals

**Goals:**

- One flag that every element type can carry, shared and undone like any other change.
- A lock that holds in every way an element can be changed by a person, including ones added later, without each action having to remember it.
- Locked elements that do not get in the way of working on the board around them.

**Non-Goals:**

- Locks that only some people may lift, or a lock owner. Any editor may unlock.
- Enforcement by the server. A browser that ignores the flag can still change the element.
- Locking a whole board or an area; making a board read-only stays the role "viewer".

## Decisions

### The flag lives in `data`

Every data type gets an optional `locked?: true`; an unlocked element has no such field. `ElementCheck.check` copies `locked` after the type's own check when it is the JSON value `true` and drops it otherwise, for all twelve types in one place.

*Alternative:* a column `locked` beside `z`. It would need a migration and a new field in `put`, `Element` and the client's `Common`, for no gain: the flag changes with the element and its version like any other field. Keeping it in `data` also means templates and boards made from them carry it without further work.

### A guard in the store, plus actions that know about it

`BoardStore.set(element)` refuses to replace a locked element with one that is still locked and differs from it; `remove` refuses to remove a locked element. Only a change that sets or clears the flag and nothing else passes, which is what the lock action sends. This is the net that holds for every action, including future ones.

Two internal changes must pass the net and say so with `set(element, { layout: true })`:

- the mind-map layout (`relayoutMap`), which writes the place of topics when their map changes; a locked topic keeps its text and cannot be dragged, but still follows its map;
- detaching the end of a line whose element is deleted (`removeWithLines`), because the line's drawing would otherwise point at nothing.

On top of the net, the actions leave locked elements out before they open a step: `deleteSelection`, nudging, aligning, distributing, ordering, colours, opacity, line options, text size and typing. Otherwise a step would be recorded that changes nothing, and with a mixed selection the unlocked part would be changed while the locked part silently stays. The bar and the menu use the same helper (`unlocked(selection)`) to decide what they offer.

*Alternative:* only the actions check. Simpler, but every new action would have to remember the lock, and missing one is exactly the accident the lock is for.

### Undo and redo skip locked elements

A person may undo a move they made before someone else locked the element. Undo and redo leave an element that is locked now as it is, unless the change being undone or redone is the lock itself. A step whose every change is skipped is dropped without effect, as a step on elements that are gone is today.

### Pressing and dragging on a locked element

A click (press and release without moving) selects a locked element, also with Shift or Cmd/Ctrl as today. A drag that starts on a locked element with the select tool starts the selection frame, as on the empty board; with the hand tool or a two-finger gesture the board pans as today. The frame and "Select all" (Ctrl/⌘ A) leave locked elements out. Double-click, Enter and typing start no editing on a locked element; the pen draws no ink onto a locked note, the stroke stays a free stroke on the board.

### What it looks like

A selected locked element gets its selection outline without resize or rotation handles and a small lock badge at its top-right corner, which also appears on hover. The badge is a button with the name "Unlock" for editors and a plain icon with the name "Locked" for viewers. The bar at the selection shows "Unlock" (icon `mdiLockOpenVariant`) when everything selected is locked, "Lock" (`mdiLock`) when nothing is, and "Lock" when the selection is mixed, which locks the rest. The same entries appear in the context menu with the shortcut. Screen readers hear "locked" in the name of the element.

### Copies

`duplicateSelection`, `connectedCopy` and `connectedBlank` drop the flag from their copies. Duplicating a selection of only locked elements is allowed: it makes unlocked copies, which is a common way to reuse a fixed element.

## Risks / Trade-offs

- **A drag in flight overwrites a lock.** If person A is dragging an element when person B locks it, A's next `put` carries the old data without the flag, and the lock is lost. → Accepted: A's drag started before the lock. B sees the element unlocked again and can lock it once more. With #89, the stored `put` comes only at the end of the gesture, which narrows the window.
- **The net hides bugs.** An action that forgets the lock records no change instead of failing visibly. → Tests in `store.test.ts` cover the net, and `actions.test.ts` checks for each selection action that a locked element stays as it is and no empty step is recorded.
- **Locked elements cannot be picked up with the frame.** People who want to move a group that includes a locked element must unlock it first. → This is the point of the lock; the badge makes the reason visible.

## Open Questions

None blocking. Whether viewers should see the lock badge at all can be decided while building; the design shows it.
