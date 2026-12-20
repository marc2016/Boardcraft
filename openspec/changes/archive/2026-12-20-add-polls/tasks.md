# Tasks

## 1. Model and server

- [x] 1.1 Add `PollData`, the element type and `poll.ts` (sizes, layout, ops, placing); `npm run typecheck` passes
- [x] 1.2 `ElementCheck.poll` and `BoardFiles`; `ElementCheckTests`
- [x] 1.3 `PollVotes`, the `poll` message, keeping votes on a put, history without a person for anonymous polls; socket tests

## 2. Board

- [x] 2.1 Draw polls in `ElementView.tsx`, also in exported pictures
- [x] 2.2 Tool "Poll" with key `Y`, placing a poll
- [x] 2.3 Voting with a tap on an answer row
- [x] 2.4 Settings in the selection bar: question, answers, several answers, names, hide result, close, start again, own vote
- [x] 2.5 Hide the pointer over anonymous polls; anonymous polls out of the shared selection
- [x] 2.6 Texts in all eight languages; names for screen readers

## 3. Checks

- [x] 3.1 Component tests and an end-to-end test
- [x] 3.2 Screenshots in English and German for the pull request
