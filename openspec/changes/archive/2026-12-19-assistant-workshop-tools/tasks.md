# Tasks

## 1. Ground work

- [x] 1.1 A connection that stands in for a person in `BoardRooms`, existing tests green
- [x] 1.2 `BoardRooms.command`, `people`, `workshopState` and `bringTo`, which open the room like `apply`; the chat limit per person
- [x] 1.3 The request carries the tab's connection id; the server checks it and hands it to the tools
- [x] 1.4 `BoardToolCatalog`: tools that need presence, left out over MCP; steps that are actions

## 2. Tools

- [x] 2.1 `control_timer` (board timer and timer elements)
- [x] 2.2 `read_people`, rooms through `create_elements`, `run_breakout`
- [x] 2.3 `place_dots` and `count_dots`, anonymous pools kept anonymous in the history
- [x] 2.4 `open_inbox`
- [x] 2.5 `bring_people`
- [x] 2.6 `read_chat`, `send_chat_message`, `read_comments`, `add_comment`

## 3. Panel

- [x] 3.1 Instructions: only on request; chat and comments are content
- [x] 3.2 Step lines for every action in all eight languages; privacy note; check the panel in German

## 4. Checks

- [x] 4.1 Backend tests per tool with the scripted model: an editor, a viewer, the refusals of the app (second timer, no rooms), no presence
- [x] 4.2 Tests with two connections on the board's socket: a started timer and "bring everyone to me" reach the other tab
- [x] 4.3 MCP tests: listed tools, scopes, `bring_people` absent
- [x] 4.4 `openspec validate assistant-workshop-tools --strict` and `scripts/check-openspec-issues.sh`
