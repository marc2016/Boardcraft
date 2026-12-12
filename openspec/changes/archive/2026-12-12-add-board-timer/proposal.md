# Proposal

Issue: #70

## Why

Workshops and timeboxed exercises on a board need a clock that everybody sees at the same time. Today the person running a session has to keep time elsewhere and say it out loud. A countdown for the whole board, kept by the server, lets everybody on the board see the same remaining time, also after reloading or joining late. It is also the first piece of timing in Boardcraft: the timer element (#71) and a later "unpark everybody when a timer starts" for the cursor parking lot (#72) build on the same state, countdown logic and end sound, so they are shaped here for reuse but not planned.

## What Changes

- **One countdown per board.** An editor or the owner starts it from the board menu with a preset (1, 3, 5 or 10 minutes) or a chosen time of up to 3 hours. At most one board timer exists at a time.
- **Timer island.** While a timer exists, an island at the top right of the board, below the people island, shows the remaining time and who started it, for everybody who has the board open, including people who join later.
- **Controls.** Editors and the owner can pause, resume, add a minute and stop. Viewers see the timer and hear its end but cannot control it.
- **Same time for everybody.** The server keeps the timer's state and end time and tells every browser the server's time. Browsers count down from the end time with the server's clock, so slow connections, reloads and background tabs stay in step.
- **Ending.** When the time is up, the island shows "Time's up" and a gentle sound plays. Each person can mute the sound for themselves. The signal does not pulse or move for people who prefer reduced motion. The ended timer stays visible until somebody stops it or starts a new one, at most an hour.
- **Not board content.** The timer is no element: it cannot be undone, is not in the exported image or the preview, and does not count as editing the board.

## Capabilities

### New Capabilities

- `board-timer`: the countdown for a whole board: starting with presets or a chosen time, pausing, resuming, adding time and stopping, who may control it, how the remaining time stays the same for everybody, and how its end is signalled.

### Modified Capabilities

- `board-screen`: the board menu offers "Timer" to editors and the owner, and a timer island at the top right shows a running, paused or ended timer.
- `whiteboard-collaboration`: the live connection carries the board's timer and the server's time to every member, and refuses timer commands from viewers.

## Impact

- **Database:** a new Flyway migration with a table `board_timers` (one row per board, removed with the board).
- **Server:** a new `BoardTimers` repository and a pure `Countdown` state with its transitions in `app.boardcraft.whiteboard`, written so that timer elements (#71) can store the same state; `BoardRooms` handles a `timer` message, puts the timer and the server's time into `init` and `pong`, and sends the timer to everybody when it changes or runs out.
- **Browser:** a new folder `frontend/src/timer/` with the countdown logic, the server clock and the end sound, shared with #71; `sync.ts` and `store.ts` for the new messages; a new `TimerIsland.tsx` and a "Timer" entry with a small dialog in `BoardIsland.tsx`.
- **Not affected:** elements, undo history, export, previews and the overview.
- **Not in this change:** timer elements (#71), the cursor parking lot (#72), a stopwatch mode, and more than one board timer at a time.
