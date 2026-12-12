# Design

## Context

See proposal.md for the why. The closest existing feature is note reactions (`ElementReactions.java`, table `element_reactions`, socket message `react`, store map `reactions`): per-person state attached to an element, open to every role, kept by the server outside the element's own data so that two people acting at the same moment never overwrite each other. Presence lives in the board room in memory (`BoardRooms.Room.connections`, each with account id, name and a colour index chosen per room). Live pointers (`cursor`) are relayed only and not stored.

## Goals / Non-Goals

**Goals:** a lot element that behaves like other elements for editing; parking state that is consistent under concurrent use, survives restarts and follows delete/undo of its lot.

**Non-Goals:** automatic emptying when a timer starts (#70, #71); parking by dragging one's live cursor into the lot; a history of who was done when.

## Decisions

### Parking state lives in its own table, not in the element's data
Table `element_parkings (board_id, element_id, account_id, parked_at)`, primary key `(board_id, account_id)`, foreign key `(board_id, element_id)` to `board_elements` with `ON DELETE CASCADE`, `account_id` to `accounts` with `ON DELETE CASCADE`, index on `(board_id, element_id)`.
- The primary key makes "one lot per person and board" a database rule; parking elsewhere is `INSERT … ON CONFLICT (board_id, account_id) DO UPDATE SET element_id = …, parked_at = …`.
- Keeping it out of the element's `data` means parking is no element change: no version bump, no undo step, and no lost update against an editor who moves the lot at the same moment. This is the same reasoning as reactions.
- Alternative: a list of account ids in the element's `data`. Rejected: every park would be an element `put` that races with edits and lands in histories.

### Deleted lots keep their rows
A deleted element stays as a tombstone in `board_elements` until purged, so its parkings stay too and come back on undo, as reactions do. When a person parks elsewhere while their old lot is deleted, the upsert moves the row, so after undo they are only in the new lot (spec scenario). Rows of deleted lots are not sent to clients; the purge removes them by cascade.

### Socket protocol
- Client → server: `{type: "park", seq, element, on: true|false}`; `{type: "unpark-all", seq, element}` (editor or owner, `requireEditor`).
- Server → everybody: `{type: "parking", by, seq?, lots: [{element, people: [{accountId, name}]}]}` with the complete list of each lot that changed, so a client that missed a message still ends right. Moving a person sends both the old and the new lot.
- `init` gets `parkings` with every live lot that has people. When an undo brings a lot back, the server adds that lot's people to the answer, as `copyReactions`/reactions do for notes.
- Refusals: `invalid_parking` for a malformed message or an element that is not a lot; a lot that is gone answers with an empty list for that element, like a reaction on a deleted note.
- All handled under the room's lock, like `react`.

### Who is present, and colours, are worked out in the browser
The browser already knows the people on the board (`init.people`, `joined`, `left`) with account id and colour. The count is the set of present account ids intersected with the lot's people; a parked person without a present connection is drawn faded grey. The server sends no counts. Alternative: store a colour per parked person. Rejected: colours are assigned per room and could clash with somebody else's later.

### Element type `parking`
`data: { x, y, w, h, label, color }` with `color` from the shape colours and `label` up to 80 characters, one line. `ElementCheck` gets a `parking` case; minimum size 160 × 96 board units. The lot is drawn as a rounded box with a dashed border in its colour, the label and count at the top, cursors in rows, the button at the bottom. Buttons and cursors are HTML in the element's overlay so that they are focusable and work with the keyboard and touch; a click on the box elsewhere goes to the normal selection and drag. The "Parking lot" tool joins the toolbar after the icon tool, shortcut `L` (`P` is the pen).

### Member removal
`BoardMembers` and `AccountRemoval` delete the person's parkings on that board along with the membership; the room is told with a `parking` message. Account deletion is covered by the cascade.

## Risks / Trade-offs

- [Parallel element types: #69 to-do list and #46 mind maps edit the same type unions, `ElementCheck` and possibly the migration number] → the change uses the next free migration number at the time of merging and is rebased on whichever lands first; type lists are additive.
- [A lot shows people from long ago who never unparked] → they are faded and not counted; "Unpark all" clears them.
- [A tenth tool does not fit the toolbar on a phone (44 px targets)] → on cramped windows the toolbar scrolls along its length instead of running out of the window; the islands stay inside it.
- [Rooms are in memory of one process] → nothing new: parkings are in the database, presence was already per process (see architecture review).

## Migration Plan

One new Flyway migration (`V<next>__element_parkings.sql`). No change to existing data. Rollback: drop the table; lot elements would then fail the element check of an older server, so rolling back the server also means deleting `parking` elements.
