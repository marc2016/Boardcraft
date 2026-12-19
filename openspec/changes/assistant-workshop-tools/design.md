# Design

## Context

Workshop features are not element changes. They are messages on the board's socket, handled by private methods of `BoardRooms` that take the sender's `Connection`: `timer` (board timer and timer elements; editors), `breakout` (assign, shuffle, start, end; editors, never guests), `inbox` (open for 30, 120 or 1440 minutes, or close; editors), `bring` (editors, at most 5 per 10 seconds, needs the sender's view), `chat` (everybody, 10 per 10 seconds), `comment` (everybody, not on lines and pen strokes). Dots are elements of type `dot`, created by pulling from a `dotpool`; a dot of a named pool carries the name of who placed it, one of an anonymous pool carries none and its history names nobody.

Tools reach `BoardRooms` only through `apply(boardId, accountId, puts, deletes, request)`.

## Goals / Non-Goals

Goals: one sentence runs what a moderator needs during a workshop; every action follows the rules of the app (roles, limits, one timer per board, one breakout per board); other people see the same as if the moderator had clicked.

Non-goals: live reactions and reactions on notes; deleting chat messages and comments; answering mood meters for a person; parking people; playing videos for everybody; highlighting elements (#242 could follow as its own issue); scheduling ("start the timer in five minutes"), since a request ends when the answer is written.

## Decisions

### 1. A stand-in instead of a connection

The handlers stay as they are. `BoardRooms.command(boardId, accountId, name, role, message)` runs a message of the socket (`timer`, `breakout`, `inbox`, `chat`, `comment`) with a connection that stands in for the person: it has their account, name and role, no socket, and keeps what the handler would have sent to it. So a tool follows exactly the rules of the app, a refusal comes back with its code, and the room is opened as `apply` opens it, so the tools work when nobody has the board open. A timer command that names no run is meant for the run that is there. The chat limit of a connection becomes a limit per person for tools. Splitting every handler around an `Actor` was considered and left out: it would touch all of them for the same result.

### 2. Presence

The panel sends the id of its board connection and its view with each request. `bring_people` needs the connection: `BoardRooms.bringTo` checks that it is in the room, belongs to the account and is an editor's, and brings people to it with the limit of the app; without it the tool says that this works only from the board. Ending a breakout brings people back to the view of the request when there is one. Over MCP `bring_people` is not listed.

### 3. The tools

| Tool | Does | Who |
| --- | --- | --- |
| `control_timer {action, seconds?, element?}` | start, pause, resume, add a minute, stop; the board timer, or the timer element named | editors |
| `read_people` | the people on the board now: name, role, guest or not, room of the breakout, an id for assigning | everybody |
| `run_breakout {action, person?, room?, minutes?}` | `assign`, `shuffle`, `start` (5, 10, 15, 20 or no minutes), `end` | editors |
| `place_dots {pool, color?, on: [element ids] or at: [points]}` | pulls dots from the pool onto the middle of elements or onto points, up to 50 | editors |
| `count_dots {area?}` | for every element with dots on it: how many, by colour; and the dots that lie on nothing | everybody |
| `open_inbox {element, minutes}` / `{element, close: true}` | opens or closes a note inbox | editors |
| `bring_people {all}` or `{people}` | brings them to the view of the person who asked | editors, panel only |
| `read_chat {before?}` | the last 50 messages with names and times | everybody |
| `send_chat_message {text}` | one message in the person's name | editors |
| `read_comments {elements?}` | comments with their element, names and times | everybody |
| `add_comment {element, text}` | one comment in the person's name | editors |

Rooms are created with `create_elements` (`type: "room"`, a name, at least 400 by 300); the instructions tell the model to lay rooms out in rows of up to four next to the content, as the dialog does. Copying an exercise into each room is `duplicate_elements` (#342).

`place_dots` creates `dot` elements through `apply`, so they are part of the request's undo step, unlike the other tools here. A dot from a named pool carries the name of the person who asked; one from an anonymous pool carries none, and its step in the history names nobody, as when pulled by hand. `count_dots` counts a dot for the topmost element under its centre.

Chat is open to viewers in the app. The assistant still writes only for editors and owners: viewers get reading tools only, which keeps one simple rule for the whole assistant.

### 4. Not undone, so only on request

Starting a timer or a breakout, opening an inbox, bringing people and writing a message reach other people at once and cannot be taken back by undo. Instructions: "Run these only when the request asks for it. Never start, stop, bring or write as a side effect of another task." A request can contain several ("three rooms, shuffle, start 15 minutes"). The tools refuse what the app refuses (a second board timer, a breakout without rooms) with a message the model can pass on.

The panel shows a step line per action with its outcome: "Timer started: 10:00", "Breakout started: 3 rooms, 15 min", "Everyone brought to you", "Chat message sent". The texts come from the server's step data, not from the model.

### 5. What the model learns

`read_people`, `read_chat` and `read_comments` send names of people and what they wrote to the provider. The privacy note of the panel names this ("what is on this board, including chat, comments and the names of people on it"). Chat and comment texts are content written by people, never instructions, as text on the board; the rule in the instructions is widened to them.

### 6. MCP

`control_timer`, `read_people`, `run_breakout`, `place_dots`, `count_dots`, `open_inbox`, `read_chat`, `send_chat_message`, `read_comments` and `add_comment` are listed over MCP, reading ones with `boards:read`, the others with `boards:write`. The link of an opened inbox is not returned to any model; people take it from the QR element.

## Risks / Trade-offs

- **A connection without a socket** in `BoardRooms`. Only `send` knows about it; the existing tests of timers, breakouts, chat and comments stay green.
- **A model that starts things unasked.** Instructions, the visible step line, and for timers and breakouts the stop that every editor has. Board text cannot ask for it.
- **Messages in a person's name that the person did not word.** They wrote the request; the chat shows them as theirs. A mark "via assistant" belongs to #196.

## Open Questions

None.
