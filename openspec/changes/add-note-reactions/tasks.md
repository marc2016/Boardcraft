# Tasks

## 1. Storage

- [ ] 1.1 Add the migration `V6__element_reactions.sql` with the table from design.md; verify with the backend test suite starting on a fresh database (`./mvnw test`).
- [ ] 1.2 Add a repository `ElementReactions` with: all reactions of a board's live notes with names, add one, take one back, the people behind one (note, emoji), and copy all of a note to a new note; cover it with a repository test, including that deleting an account removes its reactions and purging a tombstone removes the note's.

## 2. Server messages

- [ ] 2.1 Send `reactions` in `init` and handle `react` in `BoardRooms` for every role, with the checks and the `reactions` answer from design.md; test with the WebSocket tests: an editor and a viewer react and both connections see the list, an unknown emoji and a shape are refused, a reaction to a deleted note stores nothing, the same reaction twice counts once.
- [ ] 2.2 Keep `copyOf` on notes in `ElementCheck` and copy reactions when a new note names a live source; test that a duplicate gets the source's reactions, that a note without `copyOf` gets none, and that putting an existing id again copies nothing.
- [ ] 2.3 Confirm that a viewer's `put` and `delete` are still refused (existing test stays green) and add a test that two reactions sent at the same moment both count.

## 3. Browser state and sync

- [ ] 3.1 Add the six emoji and the reaction types to `model.ts`, and reactions per note to `BoardStore`, filled from `init` and `reactions` messages; unit tests in `store.test.ts`.
- [ ] 3.2 Send `react` through the outbox in `sync.ts`, apply the own reaction at once and correct it from the echo or a refusal; tests in `sync.test.ts` for the echo, a refusal and a reconnect that sends it again.
- [ ] 3.3 Add reaction steps to the history, undo and redo for editors and viewers; tests that undo takes back only one's own reaction and does nothing on a deleted note.
- [ ] 3.4 Set `copyOf` in `duplicateSelection` for notes and not in `blankCopy`; test both in `store.test.ts`.

## 4. On the board

- [ ] 4.1 Draw the chips at the note's bottom edge in `ElementView`, wrapping on narrow notes, with the own reaction ringed in the person's colour; check in `BoardScreen.test.tsx` that counts and order match the reactions.
- [ ] 4.2 Make a chip toggle one's own reaction on click, show the names after hover and on a long press without toggling; tests for click, hover and long press.
- [ ] 4.3 Add "React" with the six emoji to the selection bar for a single selected note, and let viewers select one note without handles, docking points or other buttons; tests for an editor, a viewer, and a selected shape without "React".
- [ ] 4.4 Run the app and react from two browsers, one of them a viewer, and check that counts, names, duplicate, delete with undo and a lost connection behave as in the spec.

## 5. Finish

- [ ] 5.1 Run `npm test`, `npm run lint` and `npm run build` in `frontend/`, `./mvnw verify` in `backend/`, and `openspec validate add-note-reactions --strict`; all pass.
- [ ] 5.2 Run `scripts/check-openspec-issues.sh`; it passes for this change.

## Workflow follow-up

- Archive the change with `openspec-archive-change` and open the pull request with `Closes #42`.
