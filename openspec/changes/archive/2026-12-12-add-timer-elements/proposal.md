# Proposal

Issue: #71

## Why

The board timer (#70) gives a whole board one clock. Workshops often need more than one: a countdown per group area or station, or a stopwatch next to a task. Placing timers as elements lets people put a clock where the work is, with its own label and colour, and run several at once. The countdown state, the server's clock and the end sound from #70 were cut for exactly this reuse.

## What Changes

- **Timer element.** A new element type `timer` with a box, a label, a colour of the 15 shape colours, a mode (countdown or stopwatch) and a set time for countdowns. It is placed with a new toolbar tool "Timer" (key `C`) as a 5-minute countdown, and moved, resized, copied, ordered, deleted and undone like other elements.
- **Settings.** The bar at the selection gets "Timer settings" (also on double-click or Enter) with the label, the mode and the set time. Changing these is an ordinary, undoable edit; changing mode or set time resets a timer that runs.
- **Controls on the element.** Editors and the owner get buttons on the element: start, pause or resume, reset, and "+1 min" for countdowns. Several timers run at the same time, independent of each other and of the board timer.
- **Viewers watch.** As with the board timer, viewers see every timer and hear its end, but get no controls and cannot change the settings; the server refuses their commands.
- **Same time for everybody.** The running state (run, started, paused, ends at, time left or elapsed) is kept by the server, apart from the element's data, so everybody sees the same time, also after reloading or joining late. Starting, pausing and resetting are no undo steps and do not count as editing the board.
- **Ending.** A countdown at its end shows `0:00` and "Time's up" in the element, in the end colour, and plays the end sound of #70 once, which each person can mute with the same preference as the board timer. A stopwatch has no end.
- **Picture and export.** The exported image and the overview's preview show the timer's label and set time (a stopwatch `0:00`), never a running clock and no buttons.

## Capabilities

### New Capabilities

- `timer-elements`: timer elements on a board: their data, modes and limits, the controls and who may use them, the shared running state, the end, and how they appear in pictures.

### Modified Capabilities

- `board-screen`: the toolbar offers the tool "Timer", and the bar at the selection offers "Timer settings" for a single timer.
- `whiteboard-collaboration`: the live connection carries the running state of timer elements and the server's time, refuses timer commands from viewers, and tells everybody when a countdown element ends.

## Impact

- **Database:** a new Flyway migration `V11__element_timers.sql` with a table `element_timers` (one row per timer element that has been started, removed with the board). Parallel pull requests may also add a `V10`; whichever merges second renumbers its file to the next free number.
- **Server:** `ElementCheck` checks the `timer` type; a pure `Stopwatch` next to `Countdown`; a repository `ElementTimers`; `BoardRooms` handles `timer` messages that name an element, puts the element timers into `init`, resets a timer whose mode or set time changes, removes its run when the element is deleted, and lets the one-second end job look at element timers too.
- **Browser:** `model.ts` (type `timer`), `ElementView.tsx` (drawing), a new overlay `TimerControls.tsx` (buttons, like `ReactionChips.tsx`), a new `TimerSettings.tsx` in the bar at the selection, `Toolbar.tsx`, `actions.ts`, `store.ts` and `sync.ts` for the running state, `picture.ts` for exports; `frontend/src/timer/` gains the stopwatch counting next to the countdown and is otherwise reused as it is.
- **Not affected:** the board timer, its island and its table; reactions; templates copy timer elements reset, as they never copy running state.
- **Not in this change:** a timer element that controls or follows the board timer, a sound per timer, laps for the stopwatch, and the cursor parking lot (#72).
