# Proposal

Issue: #386

## Why

Workshops often need a quick decision: "Which option do we take?". Dot voting (#314) works for notes spread on a board, and a mood meter (#323) for a feeling on a scale, but a single question with fixed answers has no element of its own. Today people draw a list of answers and put dots next to them, count by hand, and see the result grow while they still decide.

## What Changes

- **New element "Poll".** A new tool in the toolbar (key `Y`) places a poll: a tray with a strip on top to hold and move it, a question, and two or more answers as rows. A new poll asks "Question?" with the answers "Yes" and "No", anonymous, one answer per person, results shown live.
- **Voting.** Everybody who can edit the board picks an answer with a tap on its row; a second tap on it takes it back, a tap on another answer changes the vote. A poll can allow several answers, then each tap adds or takes away one. The tap does not select the poll.
- **Live result.** Each answer row fills as a bar with the number of votes and the share in percent; the strip says how many voted. A poll can hide its result: then only the number of people who voted and one's own choice show, until somebody who edits reveals it.
- **Named or anonymous.** Like the dot pool and the mood meter: a named poll shows the initials of who voted on each answer; an anonymous one hides the pointer over the poll, is never shown as selected by someone, and the history names nobody for a vote.
- **Close and start again.** Closing freezes the result: no more votes. Starting again takes all votes back and opens it.
- **Settings in the selection bar.** Editing the question and the answers (up to ten, each up to 100 characters), several answers or one, named or anonymous, hide or show the result, close or open, start again, and one's own vote as a list of check boxes for the keyboard and screen readers.
- **Checked by the server.** The server checks the poll's data with limits, decides whose vote is whose with the same keys as the mood meter, refuses votes on a closed poll and answers that do not exist, and drops votes for answers that are taken away.
- Shown in the board picture and in PNG and PDF export, since those draw the same elements; read out to screen readers with the question and the leading answer.

## Capabilities

### New Capabilities

- `polls`: poll elements: placing one, voting, what a poll shows, hidden results, named or anonymous, closing and starting again, editing question and answers, and how the server keeps votes apart.

### Modified Capabilities

None. The toolbar entry and its key are part of the new capability.

## Impact

- Frontend `frontend/src/whiteboard/`: element type `poll` in `model.ts`; a new module `poll.ts`; drawing in `ElementView.tsx`; the tap gesture in `Canvas.tsx`; `PollSettings.tsx` in the selection bar; the toolbar entry; a `poll` message in `sync.ts` and the store; anonymous polls out of the shared selection and the pointer hidden over them; texts in all eight languages. `ROOM_AT_THE_BOTTOM` grows by one tool.
- Backend: `ElementCheck` learns `poll`; `BoardFiles` knows the type; a new `PollVotes`; the board socket gets a `poll` message, keeps the votes of a poll when it is stored again, and records votes on anonymous polls without a person.
- Not in this change: creating and reading polls by the assistant and the MCP server; they follow as their own issue.
- Tests: `ElementCheckTests`, socket tests, component tests, and an end-to-end test.
