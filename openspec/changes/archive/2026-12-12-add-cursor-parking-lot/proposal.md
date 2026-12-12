# Proposal

Issue: #72

## Why

In workshops the facilitator wants to see at a glance who has finished a task. Today the pointers of the others are shown live and fade after ten seconds without movement; nothing on the board says "I am done". A parking lot, an element in which people park their cursor, gives everybody a visible, lasting "done" that the facilitator can clear for the next task.

## What Changes

- **Parking lot element:** a new element type `parking` with a box, a label (default "Done") and one of the shape colours. Editors place it with a new tool, and move, resize, recolour, duplicate and delete it like other elements; its label is edited like the text of a shape.
- **Park and unpark:** every member of the board, viewers included, parks with a "Park me" button inside the lot and unparks with "Unpark me" or by activating their own parked cursor. Both work with the pointer, a finger and the keyboard. Clicking elsewhere in the lot selects it like any element, so that it can still be moved. While parked, a person's live pointer moves as before.
- **Parked cursors:** a parked person shows as a small cursor with their name inside the lot, in their colour while they are on the board and faded while they are away. Parked cursors stay after leaving and reloading, until the person unparks or the lot is emptied.
- **Count:** the lot shows "4 of 7 done": parked people who are on the board right now, against everybody on the board right now.
- **One lot per person and board:** parking in a second lot moves the person's cursor there.
- **Unpark all:** the owner and editors empty a lot with one action from its selection menu, for example at the start of the next task.
- **Shared live, kept by the server:** who is parked where is checked and stored by the server and shared with everybody at once. Parking, unparking and emptying are not undo steps. Deleting a lot and undoing the deletion brings it back with the same parked people. A duplicated lot, a lot in a copied board or template starts empty.

Decisions taken where the issue left them open, to be confirmed in review: editors may empty a lot as well as the owner (they may delete it anyway); a person is parked in at most one lot per board; parking is by button, not by a click anywhere into the lot, so that the lot can still be grabbed and moved.

## Capabilities

### New Capabilities

- `cursor-parking`: the parking lot element, parking and unparking, the parked cursors and the count, emptying a lot, what happens on deleting, duplicating and copying, and the server's checks and storage.

### Modified Capabilities

None. The new element follows the existing requirements for elements, selecting, moving and resizing in `whiteboard-canvas`; its own rules are in `cursor-parking`.

## Impact

- **Database:** a new migration with a table of parked people (board, element, account, time), one row per person and board.
- **Backend** (`whiteboard/ElementCheck.java`, `BoardRooms.java`, a new `ElementParkings.java`): the `parking` element type is checked; new socket messages `park` and `unpark-all`; parked people are sent in `init` and broadcast as a `parking` message.
- **Frontend, board model and store** (`model.ts`, `store.ts`, `sync.ts`): the new element type, parked people per lot, the new messages.
- **Frontend, drawing and tools** (`ElementView.tsx`, `Canvas.tsx`, `Toolbar.tsx`, `SelectionMenu.tsx`, `picture.ts`): the tool, the lot with its buttons, cursors and count, "Unpark all"; exported pictures and previews show the box and label without names.
- **Toolbar on phones** (`Toolbar.tsx`): with one more tool the toolbar no longer fits a phone, so on cramped windows it scrolls along its length.
- **Tests:** unit and board screen tests in the frontend, an end-to-end test with two browsers, server tests like `ReactionTests`.
- **Parallel work:** #69 (to-do list element) and #46 (mind maps) also add element types and possibly migrations; the migration number and the element type lists are aligned when merging.
- Related, not part of this change: emptying lots automatically when the board timer starts (#70, #71).
