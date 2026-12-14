# Proposal

Issue: #197

## Why

Locks (#28) are honoured by the web app and by the MCP server, but the board WebSocket stores whatever it is sent. A browser that has not yet heard of a lock, an older tab, or any other client can still change or delete a locked element, and everybody then sees the change. The lock should hold on the server too.

## What Changes

- **The server refuses changes that a lock stops.** A `put` that changes what a locked element is or says (text, colour, size, shape, options, group, rotation and so on), and a `delete` of a locked element, are refused with the code `locked`. Nothing of the refused message is stored, and the browser takes the board as the server has it, as for every refusal.
- **What follows from other elements still goes through.** The web app moves locked elements as a consequence of other changes: a mind map places its topics and unfolds a topic that gets a new one, a room carries what lies in it, a table places its notes and grows with them, notes go into and out of cells, and a line whose element is gone gets a free end. The server lets a locked element keep its lock and be moved as a whole, brought forward or back, get its table cell, its table size, an unfolded topic and free line ends. It cannot tell such a move from a drag; the web app keeps stopping drags.
- **Unlocking** is taken when nothing but the lock changes.
- **To-do lists.** Ticking a locked list still works; writing, adding, removing and moving its entries is refused with `locked`.
- **Bug fixed on the way:** ticking an entry dropped the lock, group and rotation of the list, because the list was checked again without them. They now stay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `element-locking`: the server enforces locks instead of only storing them.

## Impact

- Backend: new `LockCheck`, checks in `BoardRooms.store`, `BoardRooms.remove` and `BoardRooms.todo`; `TodoChanges` keeps the common fields. Applies to browsers and to the MCP server, which already checked locks itself.
- Frontend: no change. A refusal with `locked` is handled like every other refused change.
- No migration, no new texts.
