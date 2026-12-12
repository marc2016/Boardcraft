# Tasks

## 1. Data and server

- [ ] 1.1 Add `label?: string` and `LINE_LABEL_MAX = 200` to `LineData` in `model.ts`; verify with `npm run typecheck`.
- [ ] 1.2 Keep an optional `label` in `ElementCheck.line` (string, at most 200, dropped when empty); add backend tests for a kept label, a missing label and a refused 201-character label; verify with `./mvnw verify`.

## 2. Geometry

- [ ] 2.1 Add `pathMiddle(points)` and `lineLabelBox(line, scene)` to `geometry.ts`, with unit tests for straight, elbow and curved paths (`npx vitest run geometry`).
- [ ] 2.2 Let the hit test of a line include its label box and its bounds include the label; unit tests for a click on the label and for bounds (`npx vitest run geometry`).

## 3. Drawing

- [ ] 3.1 Draw the label (background in the board colour, text in the line's colour, one row per line of text) in the line case of `ElementView`, hidden while edited; check with a `BoardPicture` test that the label text is in the overview picture.

## 4. Editing

- [ ] 4.1 Add `typeLineLabel` to `actions.ts` (sets or removes `label`, caps at 200) with unit tests in `actions.test.ts`.
- [ ] 4.2 Add `LineLabelField` to `TextEditor.tsx`: textarea at the middle of the line, Enter and Escape end, Shift+Enter breaks the line.
- [ ] 4.3 Start label editing for a line from double click and double tap in `Canvas.tsx` and from Enter in `keys.ts`, without changing `hasText`; `BoardScreen.test.tsx` cases for double click, Enter, empty label removed, undo and a locked line.
- [ ] 4.4 Add "Edit label" to the bar at a selected line and to the menu of the selection, and show the touch edit button for one selected line.

## 5. Reading

- [ ] 5.1 Put the quoted label into `describeLine` in `reading.ts`; test in `reading.test.ts`.

## 6. End to end

- [ ] 6.1 e2e (`e2e/board.ts` helpers): label an arrow by double click, move a docked shape and check the label stays at the middle, reload and see it kept, and a second page sees it (`collaboration.spec.ts`).
- [ ] 6.2 Touch e2e (`board.touch.spec.ts`): double tap an arrow, type a label, see it on the board.
- [ ] 6.3 Run `npm run lint`, `npm run typecheck`, `npx vitest run`, the e2e suites touched and `scripts/check-openspec-issues.sh`.

## Workflow follow-up

- Archive the change and open a pull request that says `Closes #137`.
