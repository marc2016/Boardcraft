## 1. Room elements

- [ ] 1.1 Element type `room` in `ElementCheck` (name 1–40, min 400 × 300, shape colours) with tests
- [ ] 1.2 Draw rooms below all elements with a name tab and tint; toolbar tool "Room"; rename in the tab
- [ ] 1.3 Elements whose middle is inside move with the room (one undo step); no room inside a room
- [ ] 1.4 "Create rooms" dialog (2–12, grid next to the content, copy of the selection into each), one undo step
- [ ] 1.5 Rooms in exported pictures, PDFs, templates and the time machine

## 2. Server

- [ ] 2.1 Migration: `board_breakouts` and `board_breakout_members` (account or guest, room element)
- [ ] 2.2 `BoardBreakouts` repository; loaded with the board, forgotten after 12 hours
- [ ] 2.3 Live message `breakout` in `BoardRooms`: assign, shuffle, start (with board timer), move, end; owner and editors only; full state sent to everybody
- [ ] 2.4 Late comers to the emptiest room; deleted rooms unassign their people; guests included
- [ ] 2.5 Tests: roles, shuffle evenly, start with timer, two starts at once, late comer, deleted room, reload, 12 hours

## 3. Web app

- [ ] 3.1 Store and sync of the breakout state
- [ ] 3.2 Breakout panel: rooms with people, "Not assigned", move menu, "Shuffle", duration, "Start breakout"
- [ ] 3.3 Gliding views on start, move and end (reuse the highlight jump); following ends
- [ ] 3.4 Bar for participants (room, time, "Back to my room", "Time's up") and for facilitators (rooms, "Bring everyone back")
- [ ] 3.5 Texts in all eight languages; check panel and bar in German on a phone
- [ ] 3.6 Unit tests (shuffle, emptiest room, inside a room) and e2e tests with several pages and a guest
