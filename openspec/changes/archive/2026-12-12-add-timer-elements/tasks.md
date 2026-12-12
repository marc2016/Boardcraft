# Tasks

## 1. Element and storage on the server

- [x] 1.1 Check the type `timer` in `ElementCheck` (box with a minimum of 96 × 64, label up to 80 characters, 15 shape colours, mode, `seconds` from 5 to 10 800); `ElementCheckTests` for a valid timer and each refusal.
- [x] 1.2 Add the record `Stopwatch` with `start`, `pause`, `resume` and `elapsed`; plain unit test with a fixed clock, including pause and resume.
- [x] 1.3 Add `V12__element_timers.sql` with the table from design.md (check constraints per mode and state, foreign key to `board_elements` with cascade) and a repository `ElementTimers` (read a board's timers, save, delete by ids); repository tests for both modes, for deleting, and that purging a tombstone and deleting a board remove the row.

## 2. Server messages and the end

- [x] 2.1 Handle `timer` messages with `element` in `BoardRooms` under the room's lock: editor check, live timer of this board, `start`/`pause`/`resume`/`reset`/`add` with the `run` check, `add` for countdowns only, `elementTimer` with `now` to everybody, the current state to the sender of a stale command; WebSocket tests for each action in both modes, a viewer refused, a note refused, two starts at the same moment, and that "last worked on" does not change.
- [x] 2.2 Put `elementTimers` into `init`; test that a person joining sees running, paused and ended timers of both modes.
- [x] 2.3 Reset the running state in `put` when mode or set time changes, and delete it in `delete`; tests that moving or recolouring keeps it running, that a new set time and an undo of it reset it, and that a deleted and restored timer comes back reset.
- [x] 2.4 Let `tellTimerEnds` tell ended countdown elements once per run, and count runs that ended before the room was opened as told; test with the test clock that every connection gets `ended` once, that "+1 min" after the end is told again, and that stopwatches and paused countdowns send nothing.

## 3. Browser model and state

- [x] 3.1 Add the type `timer` to `model.ts` (data, size, colours, attachable) and `frontend/src/timer/stopwatch.ts` with `elapsed`; unit tests in `model.test.ts` and `stopwatch.test.ts`.
- [x] 3.2 Keep element timers in `BoardStore` from `init` and `elementTimer`, and drop the state of an element that is deleted; `store.test.ts`.
- [x] 3.3 Send element timer commands from `sync.ts` only while connected, with the run seen, and drop them with a notice otherwise; `sync.test.ts` for a command, a refusal and a command while reconnecting.
- [x] 3.4 Play the end sound once per run of an element on the first of the local count and the server's `ended`, only if seen running; tests for both orders, for two timers ending together and for joining after the end.

## 4. On the board screen

- [x] 4.1 Draw timers in `ElementView` (tint, outline, label, time in tabular figures, paused mark, end colour and pulse without reduced motion) with only the time re-rendering each second; component tests for a countdown not started, running, paused and ended, a stopwatch, and the spoken name.
- [x] 4.2 Add the overlay `TimerControls` with start, pause or resume, reset, "+1 min" and the sound button, names that include the label, only the sound button for viewers, hidden when too small on the screen; tests in `BoardScreen.test.tsx`.
- [x] 4.3 Add the tool "Timer" (key `C`) to `Toolbar.tsx` and `actions.ts`, placing a 5-minute countdown and choosing select again; tests for the key and for placing and undoing.
- [x] 4.4 Add `TimerSettings` to the bar at the selection for one timer, opened also by double-click and Enter, with label, mode, minutes and seconds and the range message; colour in the bar from the shape colours; tests for each field, undo of a change and no settings for a viewer or a mixed selection.
- [x] 4.5 Draw timers in `picture.ts` with label and set time; `picture.test.ts` with a running timer.

## 5. End to end and checks

- [x] 5.1 Add `e2e/timers.spec.ts` against the mocked board server: place a timer, set label and time, start, pause, "+1 min", reset, two timers running at once, a viewer without controls, and the end with "Time's up"; run it with the other e2e specs that touch the toolbar.
- [x] 5.2 Run `./mvnw clean verify`, `npm run lint`, `npm test` and the e2e suite, `openspec validate add-timer-elements --strict` and `scripts/check-openspec-issues.sh`; all pass.
- [x] 5.3 Check in the real app with two browsers (an editor and a viewer) that timers run in step, survive a reload, end together with the sound and that the viewer has no controls.

## Workflow follow-up

- Before merging, check that no other pull request merged a `V10` migration meanwhile; renumber if so.
- Archive the change and open the pull request with `Closes #71`.
