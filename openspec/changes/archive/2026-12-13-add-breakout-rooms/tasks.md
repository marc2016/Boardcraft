## 1. Room elements

- [x] 1.1 Element type `room` in `ElementCheck` (name 1–40, min 400 × 300, shape colours) with tests
- [x] 1.2 Draw rooms below all elements with their name and tint; rename by typing the name
- [x] 1.3 Elements whose middle is inside move with the room (one undo step); no room inside a room
- [x] 1.4 "Create rooms" in the breakout dialog (1–12, grid next to the content, copy of the selection into each), one undo step
- [x] 1.5 Rooms in exported pictures, PDFs, templates and the time machine (drawn by the same element view)

## 2. Server

- [x] 2.1 Migration: `board_breakouts` and `board_breakout_members` (account or guest, room element)
- [x] 2.2 `BoardBreakouts` repository; loaded with the board, forgotten after 12 hours
- [x] 2.3 Live message `breakout` in `BoardRooms`: assign, shuffle, start (with board timer), move, end; owner and editors only; full state sent to everybody
- [x] 2.4 Late comers to the emptiest room; deleted rooms unassign their people; guests included
- [x] 2.5 Tests: roles, shuffle evenly, start with timer, two starts at once, late comer, deleted room, reload, 12 hours

## 3. Web app

- [x] 3.1 Store and sync of the breakout state
- [x] 3.2 Breakout dialog: rooms with people, "Not in a room", move menu, "Shuffle", duration, "Start breakout"
- [x] 3.3 Gliding views on start, move and end (reuse the highlight jump); following ends
- [x] 3.4 Bar for participants (room, "Back to my room", "Time's up"; the timer island shows the time) and for facilitators (rooms, "Bring everyone back")
- [x] 3.5 Texts in all eight languages; check dialog and bar in German on a phone
- [x] 3.6 Unit tests (shuffle, emptiest room, inside a room) and e2e tests with several pages and a guest
