# Proposal

Issue: #89

## Why

While an element is dragged, the browser sends a stored `put` with every dragged element every 50 ms, and the server writes each element with its own upsert while it holds the lock of the whole board. Three people dragging 50 elements each make about 3000 single upserts a second on one board: the lock stays busy, everybody on the board waits, and the database round trip is part of the felt latency. With about 1500 users this does not scale.

## What Changes

- **Positions during a gesture are passed on, not stored.** While a step (one gesture) is open, the browser sends what changed as a new `move` message at most 20 times a second. The server checks it, does not store it, takes no board lock for it and passes it on to the others, like a pointer. The stored `put` goes out once, when the step ends.
- **Long steps still reach the database.** A step that stays open longer than two seconds (a long drag, a long time typing) is stored in between every two seconds, so a closed tab loses at most that much.
- **New elements are stored at once.** An element created during a step (drawn, pasted, duplicated by dragging) is stored with its first change, so that the others never see an element that the database does not know.
- **Others see the move as now.** A `move` from somebody else glides the elements like a stored change does today. It does not change the element's version. If that person leaves before their step is stored, their elements go back to the stored state.
- **One statement per message.** The server stores all elements of a `put` with one upsert instead of one per element, and looks up the types of all sources of duplicated notes in one query instead of one per note.
- **Sending before storing was checked and is not done.** The stored change keeps going out after it is stored, under the board's lock, because the version that others need comes from the database and the order of stored changes must stay the same for everybody. With `move` the stored changes are rare enough.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-collaboration`: changes during a gesture reach the others without being stored; the stored change follows when the gesture ends or every two seconds; a person who leaves mid-gesture leaves the stored state behind.

## Impact

- Frontend: `frontend/src/whiteboard/sync.ts` (sending `move`, the two-second checkpoint, creations at once, receiving `move`), `store.ts` (showing others' moves without a version, taking them back when a person leaves), unit tests in `sync.test.ts` and `store.test.ts`, the mocked server in `e2e/boardServer.ts`.
- Backend: `BoardRooms` (new `move` message, passed on without lock or database), `BoardElements.put` (one upsert for all elements), `copyReactions` (one type lookup), tests in `WhiteboardTests`.
- No database migration. Old browsers keep working: they still send `put` every 50 ms, which the server still accepts. A new browser and an old one on the same board both see each other's changes; the old one simply ignores `move` (it does not know the type) and sees the change when the gesture ends.
