# Tasks

Before stage 2: `ElementCopies` of #342 is merged.

## 1. Grants

- [ ] 1.1 Grant tokens (sign, check, modes, 60 minutes) next to `DeleteTokens`
- [ ] 1.2 Stream event `grant`; the request takes `grants` and continues; at most three prompts per request
- [ ] 1.3 Panel: the prompt, Allow re-sends the request, tokens kept with the conversation, "Not now"

## 2. Tools

- [ ] 2.1 `list_boards` with a search word in the panel; the open board marked
- [ ] 2.2 `read_other_board` and `search_boards` on granted boards
- [ ] 2.3 `BoardTools.copyElements` with image copies; `copy_from_board` and `copy_to_board`
- [ ] 2.4 `create_board` (three per request), granted for writing in the conversation
- [ ] 2.5 Boards with the assistant switched off are not available
- [ ] 2.6 MCP: `create_board` and `copy_elements_to_board`

## 3. Panel and checks

- [ ] 3.1 Instructions, step lines with board names and "Open board", privacy note, all eight languages; check in German
- [ ] 3.2 Backend tests with the scripted model: no grant, a forged and an expired grant, a grant for another person, viewer on the other board, a board with the assistant off, a note that orders reading another board
- [ ] 3.3 e2e: "copy these to a new board 'Launch'" creates the board with the copies and offers the link
- [ ] 3.4 `openspec validate assistant-across-boards --strict` and `scripts/check-openspec-issues.sh`
- [ ] 3.5 Before archiving: read "What the assistant may do" in the main spec again and keep what other changes (#338, #340) wrote into it
