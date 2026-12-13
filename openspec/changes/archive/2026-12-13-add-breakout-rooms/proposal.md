# Breakout rooms on a board for workshops

Issue: #270

## Why

In workshops the facilitator often splits the participants into small groups for ten or twenty minutes and brings them back afterwards. Today this means calling out "group 1 works top left, group 2 bottom right" and hoping everybody finds their spot. Boardcraft already has the parts around it (board timer #70, following a view #30, highlights #242, cursor parking #72), but nothing that groups people and sends them to their own area of the board.

## What Changes

- A new element **room**: a named frame on the board that marks an area. It lies below the other elements, is moved, resized, copied and deleted like a shape, and elements inside it move with it.
- **Create rooms** in the breakout dialog places 1 to 12 empty rooms next to the content in one step; with something selected it copies the selection into every room, so that each group starts with the same exercise.
- A **breakout** dialog in the board menu for the owner and editors: who is on the board, which room each person is in, assignment by hand or "Shuffle" (evenly at random), and a duration.
- **Start breakout**: every assigned person's view glides to their room and a bar below the board timer shows "You're in Room 2" and "Back to my room". The board timer runs for the duration.
- During the breakout people who join late go to the room with the fewest people; the facilitator can move people between rooms and jump into each room.
- **Bring everyone back** ends the breakout: every view glides to the facilitator's view. When the time is up, everybody sees "Time's up" and the facilitator brings them back.
- People may look at and edit other rooms; the bar leads them back to their own (stricter variants are a later issue).
- The breakout and its assignments are stored per board, so a reload or a lost connection keeps a person in their room. Guests take part like members.

## Capabilities

### New Capabilities

- `breakout-rooms`: room elements, creating rooms, assigning people, starting and ending a breakout, the bar and what late comers and guests see.

### Modified Capabilities

## Impact

Server: new element type `room` in `ElementCheck`; a breakout per board in a new table (migration) with its assignments by account or guest; live message `breakout` in `BoardRooms` (start, assign, shuffle, move, end), checked for owner and editors, passed to everybody; starting reuses the board timer. Web app: room element on the canvas, "Create rooms", the breakout dialog, the bar, gliding views (reusing the highlight jump), texts in all eight languages. Exported pictures and PDFs show rooms as frames. Related: #30, #70, #72, #242, #13 (guests).
