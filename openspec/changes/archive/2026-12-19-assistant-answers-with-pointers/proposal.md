# Proposal

Issue: #346

## Why

The assistant already answers questions about a board, for viewers too. Three things keep the answers weaker than they could be. An answer is plain text: "the note about pricing" has to be found by eye on a board with 200 notes. The assistant does not see the results people left on the board: reactions on notes and mood meters are missing from what it reads. And on a large board it is given the 300 elements nearest to the view, which it tends to take for the whole board.

## What Changes

- **Answers point to elements.** Where an answer talks about an element, the panel shows a short link in the text. A tap glides the view to the element and lets it light up for a moment. Several elements ("these four notes") become one link that shows all of them.
- **Results are readable.** `read_board` and the board summary give the reactions on a note as counts per emoji, and for a mood meter the number of sliders, their average and spread; names only where the meter is named. (Dots are counted by `count_dots`, #341.)
- **The whole board.** With each request the model gets the size of the board next to the summary: how many elements of which kind there are and how many of them the summary leaves out. The instructions tell it to read the rest before it answers a question about the whole board. `read_board` can page through boards with more than 1,000 elements.
- **Honest answers.** The instructions for questions: answer from the board, say when the board does not say, keep own conclusions apart from what is written.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: pointers in answers, results in what the assistant reads, questions about large boards.
- `mcp-server`: reactions and mood meters in `read_board`, paging.

## Impact

- Backend: `BoardTools.summary` and `readBoard` (reactions from `ElementReactions`, mood values, `offset`); `AssistantRuns` (board size in the prompt, instructions, pointers checked against the board).
- Frontend `AssistantPanel.tsx`: pointers as links, gliding and lighting up with the existing view and highlight code; texts in eight languages.
- No migration.
