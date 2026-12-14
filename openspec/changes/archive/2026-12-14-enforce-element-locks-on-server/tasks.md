# Tasks

## 1. Server

- [x] 1.1 `LockCheck`: which changes a locked element takes, per type
- [x] 1.2 `BoardRooms.store` refuses a message that changes a locked element otherwise, with `locked`
- [x] 1.3 `BoardRooms.remove` refuses deleting a locked element, with `locked`
- [x] 1.4 `BoardRooms.todo` refuses every change of a locked list but ticking, with `locked`
- [x] 1.5 `TodoChanges` keeps lock, group and rotation of a list when an entry changes

## 2. Tests

- [x] 2.1 Unit tests for `LockCheck` (strokes, topics, sizes, unlocking)
- [x] 2.2 Socket tests: text kept, whole message refused, no delete, unlock, placing, free line end, to-do lists
- [x] 2.3 Existing lock test unlocks without moving
