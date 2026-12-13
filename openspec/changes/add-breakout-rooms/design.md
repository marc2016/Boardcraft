## Context

`BoardRooms` holds one live room per open board (the name means the server's group of connections, not the new rooms on the board). It already passes on live messages (`view`, `follow`, `highlight`) and keeps stored state per board, such as the board timer in `board_timers`, loaded when the first person opens the board. Connections know their account or guest id and their role. The web app can glide the view to a box since highlights (#242). There is no frame or area element yet.

## Decisions

- **Rooms are elements.** A room is a new element type `room` with a name (up to 40 characters, default "Room 1", "Room 2", …; blank shows as "Room", so that typing never sends a refused element), a size (at least 400 × 300, new ones 1200 × 800) and one of the shape colours as a light tint. It is drawn below every other element (the board order puts rooms first), with its name at the top left. It is grabbed by its name strip or its edge; inside, presses select and pan as on the empty board. Rooms are made in the breakout dialog; they get no toolbar button, as one more button would push the undo island to the top on 1440 px wide screens. Rooms are useful on their own as frames, are kept in templates, copies and exports, and the breakout needs no separate list of areas. In code the breakout is called `breakout` to keep apart from `BoardRooms`.
- **What is inside.** An element belongs to a room when its middle lies inside the room's bounds. Moving a room moves those elements along (as one undo step), locked ones too; resizing does not move them. What a dragged room carries is found once when the drag starts, so that a room dragged over others takes nothing on the way. Rooms do not carry rooms.
- **Create rooms.** The breakout dialog asks for the number (1 to 12, default 4) and places them in a grid of up to 4 columns to the right of the board's content, with 80 px between them, and glides the view there. With a selection, the selection is copied into the middle of each room's body (as a paste does: groups, ink and branches included), and the rooms grow to hold it. One undo step.
- **The breakout.** Stored in `board_breakouts` (board, state `assigning` or `running`, started by, started at) and `board_breakout_members` (board, account or guest, room element). At most one per board. It lives on while the board is closed; an ended breakout is deleted. A breakout older than 12 hours ends on the next load.
- **Who runs it.** Owner and editors, as for the board timer. Viewers and guests are assigned and follow but cannot change anything.
- **Dialog.** "Breakout rooms" in the board menu opens a dialog: one list per room with the people in it, plus "Not in a room". A person is moved with a room menu next to the name (tap, no dragging needed on a phone). "Shuffle" spreads everybody present evenly and at random; the facilitator stays unassigned unless placed. Duration: 5, 10, 15, 20 min or none. "Start breakout" needs at least one room.
- **Start.** The server stores `running`, starts the board timer when a duration is set (replacing a timer that runs) and sends `breakout` with the assignments to everybody. Each assigned person's view glides to fit their room; following a person ends.
- **The bar.** A small island at the right, below the board timer (which already shows the time left): room name, "Time's up" once the timer of the breakout ends, and "Back to my room" (icon only on a phone). The facilitator's bar shows "Breakout running", a menu of the rooms to jump into (and "Manage rooms"), and "Bring everyone back". Comments and chat panels move one row down while it shows. Gliding fits the room into the free part of the screen at up to 100 %.
- **Late comers and leavers.** A person who opens the board while it runs goes to the room with the fewest people present and is told so; the facilitator sees it in the dialog. Somebody who leaves keeps their room for the case they come back.
- **Freedom.** Nothing is locked: people can look at and edit other rooms. A stricter mode (others' rooms read-only or covered) is left for a later issue.
- **Time's up.** When the board timer of the breakout ends, everybody sees "Time's up" in the bar. Nobody is moved until the facilitator brings them back.
- **Bring everyone back.** The server deletes the breakout, stops its timer if it still runs and sends `breakout` `ended` with the facilitator's view; every view glides there.
- **Deleting a room** while a breakout runs moves its people to "Not in a room"; they keep their view.
- **History.** The breakout is not part of the board's history and undo; the room elements are.
- **Limits.** At most 12 rooms in a breakout (rooms beyond that on the board are ignored for "Shuffle"), at most 200 assignments, messages checked like other board messages.

## Risks

- Gliding views of 30 people at once is only a message per person; the views are computed in each browser.
- Two facilitators changing assignments at the same time: the server applies them in order and sends the full list each time, so everybody ends with the same state.
- "Room" is used in the code for board connections; the new code uses `breakout` and `room element` to avoid confusion.
