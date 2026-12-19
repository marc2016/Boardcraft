# Proposal

Issue: #341

## Why

Somebody who moderates a workshop alone has both hands full: watching the group, the time and the board. The features for this exist (board timer, timer elements, breakout rooms, dot pools, note inboxes, "Bring everyone to me", chat, comments), but each sits behind its own menu. The assistant could run them from one sentence, "start 10 minutes", "three rooms, shuffle, 15 minutes", "which idea has the most dots?", and today it can do none of it, because its tools only know elements.

## What Changes

New tools next to the element tools, each acting as the person who asked and through the same rules as the app:

- **Timers:** `control_timer` starts, pauses, resumes, lengthens and stops the board timer or a timer element.
- **Breakout rooms:** `create_elements` creates rooms; `run_breakout` assigns people, shuffles, starts with a duration and brings everyone back. `read_people` says who is on the board, so that people can be assigned by name.
- **Dots:** `place_dots` takes dots from a pool and puts them on elements or places; `count_dots` reads how many dots lie on which element, the answer to "what won?".
- **Note inboxes:** `open_inbox` opens a QR inbox for 30 minutes, 2 hours or a day, and closes it.
- **Bring everyone to me:** `bring_people` brings everybody, or named people, to what the person who asked sees.
- **Chat and comments:** `read_chat` and `read_comments` let the assistant summarise them; `send_chat_message` and `add_comment` write in the person's name.

Rules that come with them:

- These actions are no changes of elements and are not undone with the request. The assistant runs them only when the request asks for them, and the panel shows each as its own step line ("Timer started: 10:00").
- Viewers get the reading tools only.
- The tools that need the person's place on the board (`bring_people`, ending a breakout) exist only in the panel. The others are offered over MCP as well.
- Live reactions and reactions on notes stay out: they are a person's own gesture and one tap away.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: running workshop features, what is not undone, reading people, chat and comments.
- `mcp-server`: the workshop tools for outside assistants.

## Impact

- Backend `app.boardcraft.whiteboard.BoardRooms`: the handlers for `timer`, `breakout`, `inbox`, `bring`, `chat` and `comment` take an actor (account, name, role, the connection if there is one) instead of a connection, so that tools can call them; new public entries for tools. New `app.boardcraft.mcp.WorkshopTools`; `BoardToolCatalog` marks tools as "needs presence".
- Backend `app.boardcraft.assistant`: the request names the connection of the tab that asked; step lines for actions; the privacy note covers names of people, chat and comments.
- Frontend: the panel sends its connection id, new step texts in eight languages.
- No migration.
- Related: #338 creates timers, pools and inboxes as elements; #196 marks assistant edits in the history.
