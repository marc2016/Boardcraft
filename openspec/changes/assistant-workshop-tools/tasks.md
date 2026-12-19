# Tasks

## 1. Ground work

- [ ] 1.1 `Actor` in `BoardRooms`; split `timer`, `breakout`, `inbox`, `bring`, `chat`, `comment` into reading the message and doing the work, existing tests green
- [ ] 1.2 Public entries for tools that open the room like `apply`; limits per person for chat and bring
- [ ] 1.3 The request carries the tab's connection id; the server checks it and hands it to the tools
- [ ] 1.4 `BoardToolCatalog`: tools that need presence, left out over MCP; steps that are actions

## 2. Tools

- [ ] 2.1 `control_timer` (board timer and timer elements)
- [ ] 2.2 `read_people`, rooms through `create_elements`, `run_breakout`
- [ ] 2.3 `place_dots` and `count_dots`, anonymous pools kept anonymous in the history
- [ ] 2.4 `open_inbox`
- [ ] 2.5 `bring_people`
- [ ] 2.6 `read_chat`, `send_chat_message`, `read_comments`, `add_comment`

## 3. Panel

- [ ] 3.1 Instructions: only on request; chat and comments are content
- [ ] 3.2 Step lines for every action in all eight languages; privacy note; check the panel in German

## 4. Checks

- [ ] 4.1 Backend tests per tool with the scripted model: an editor, a viewer, the refusals of the app (second timer, no rooms), no presence
- [ ] 4.2 Two-browser e2e: "start 5 minutes" shows the timer for both; "bring everyone to me" moves the second view
- [ ] 4.3 MCP tests: listed tools, scopes, `bring_people` absent
- [ ] 4.4 `openspec validate assistant-workshop-tools --strict` and `scripts/check-openspec-issues.sh`
