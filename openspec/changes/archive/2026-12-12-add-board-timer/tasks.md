# Tasks

## 1. Countdown and storage on the server

- [x] 1.1 Add the record `Countdown` with `start`, `pause`, `resume`, `add`, `remaining` and `ended` and the limits from design.md (5 s to 3 h, "+1 min" up to 3 h left, "+1 min" after the end resumes with one minute); cover it with a plain unit test with a fixed clock, including pause and resume across the end and adding to an ended timer.
- [x] 1.2 Add the migration `V7__board_timers.sql` with the table from design.md; verify that the backend test suite starts on a fresh database (`./mvnw test`) and that deleting a board or an account behaves as the foreign keys say.
- [x] 1.3 Add a repository `BoardTimers` that reads a board's timer with the starter's name, writes it, deletes it, and deletes timers ended more than an hour ago; repository test for each, including a starter whose account is gone.

## 2. Server messages and the end

- [x] 2.1 Handle `timer` messages in `BoardRooms` under the room's lock: editor check, `start` with `timer_exists`, commands with a stale `run` answered with the current timer, and the `timer` message with `now` to everybody; WebSocket tests for start, pause, resume, "+1 min", stop, a viewer refused, two starts at the same moment, and that "last worked on" does not change.
- [x] 2.2 Put `timer` and `now` into `init` and `now` into `pong`; test that a person joining sees a running, a paused and an ended timer, and none after it was stopped.
- [x] 2.3 Tell the end and forget the timer an hour later from a job that looks at the open rooms every second (see design.md, decision 5); test with a short timer and the test clock that every connection gets `ended` once at the end and `timer: null` an hour later, that "+1 min" after the end is told again, that a paused timer sends nothing, and that a timer that ran out while nobody was there is shown ended without telling.
- [x] 2.4 Delete timers ended more than an hour ago in the hourly job next to `purgeTombstones`; test the job.

## 3. Shared timer parts in the browser

- [x] 3.1 Add `frontend/src/timer/countdown.ts` with the countdown type, `remaining` and `format`; unit tests for running, paused and ended states and for `m:ss` and `h:mm:ss`.
- [x] 3.2 Add `frontend/src/timer/serverClock.ts` with the offset from `init` and from ping and pong, the shortest of the last five round trips winning, on `performance` time; unit tests with a clock two minutes off and with one slow round trip.
- [x] 3.3 Add `frontend/src/timer/endSound.ts` with the Web Audio chime, unlocking on the first gesture, and the mute preference in `localStorage`; unit tests with a stubbed `AudioContext` that the sound plays once, not when muted and not before unlocking.
- [x] 3.4 Add a hook that re-renders on each full second of the remaining time and on `visibilitychange`; test with fake timers that it shows the right time after a long gap.

## 4. Browser state and sync

- [x] 4.1 Keep the timer and the server clock in `BoardStore`, filled from `init`, `timer` and `pong`; unit tests in `store.test.ts`.
- [x] 4.2 Send timer commands from `sync.ts` only while connected, drop them with a notice otherwise, and show the refusal `timer_exists`; tests in `sync.test.ts` for a command, a refusal and a command while reconnecting.
- [x] 4.3 Play the end sound once per `run` on the first of the local count and the server's `ended`, and only if the timer was seen running; tests for both orders and for joining after the end.

## 5. On the board screen

- [x] 5.1 Add "Timer" to the board menu for editors and the owner while no timer exists, with the start dialog of presets and minutes and seconds; tests in `BoardScreen.test.tsx` for an editor, a viewer, a running timer hiding the entry, the range check and the focus on closing.
- [x] 5.2 Add `TimerIsland.tsx` at the top right below the people island with time, starter, sound button and, for editors, pause or resume, "+1 min" and "Stop"; move the error island below it; tests for running, paused and ended states, a viewer without controls, and the live region saying "Time's up" once.
- [x] 5.3 Show the end signal with a pulse that is left out under `prefers-reduced-motion`, and place the island below the corner islands on phone-sized screens; check with the screenshot script (`npm run screenshots`) on a wide and a phone-sized window, with and without reduced motion.
- [x] 5.4 Check that undo, the export and the preview ignore the timer; tests that undo after starting undoes the last element change and that the exported picture has no timer.

## 6. Finish

- [x] 6.1 Run the app with two browsers, one a viewer with a computer clock set two minutes ahead; check that the times agree within a second, the end shows for both, "+1 min" after the end and pause reach the other, and a reload and a server restart keep the timer. (A tab in the background cannot be throttled in a headless browser; that path, the server telling the end, is covered by `TimerTests` and `sync.test.ts`.)
- [x] 6.2 Run `npm test`, `npm run lint`, `npm run typecheck` and `npm run build` in `frontend/`, `./mvnw verify` in `backend/`, `openspec validate add-board-timer --strict` and `scripts/check-openspec-issues.sh`; all pass.
