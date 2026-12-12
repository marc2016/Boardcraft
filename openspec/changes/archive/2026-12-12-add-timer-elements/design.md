# Design

## Context

#70 (change `add-board-timer`, archived) built the board timer and cut its parts for this change: the server's pure `Countdown` record, the `timer` message handled under the room's lock in `BoardRooms`, the one-second job `tellTimerEnds` that tells ended timers, and in the browser `frontend/src/timer/` with `countdown.ts`, `serverClock.ts`, `endSound.ts` and `useRemaining.ts`. Its design (decision 8) planned that timer elements reuse these and that their commands are the same `timer` message with an `element` field.

Elements live in `board_elements` as JSON data with a version; every change goes through `put` and `delete`, is checked by `ElementCheck`, counts as editing the board (`changed()`), and is an undo step in the browser. Deleting keeps a tombstone row. The board timer, in contrast, is no element and lives in `board_timers`.

## Goals / Non-Goals

**Goals:**

- The settings of a timer (label, colour, mode, set time, box) are ordinary element data: undo, copy, templates, export and conflict handling work as for every element.
- The running state is not element data: controlling a timer is never an undo step, never overwritten by a concurrent edit or an undo, and never copied.
- Reuse `Countdown`, the end job, the server clock and the end sound without moving them.

**Non-Goals:**

- Any link between timer elements and the board timer.
- Laps, a sound per timer, timers that start each other.
- Running across server processes; rooms do not do that either.

## Decisions

### 1. Settings in the element, running state in its own table

Element data of type `timer`:

```json
{ "x": 0, "y": 0, "w": 200, "h": 120, "label": "Group A", "color": "blue",
  "mode": "countdown", "seconds": 300 }
```

`seconds` is kept for a stopwatch too (so switching back keeps the time) but not used by it. New timers are 200 × 120; no timer is smaller than 96 × 64, so the label and the time stay readable.

The running state is a row in a new table `element_timers` (migration `V12__element_timers.sql`):

| Column        | Meaning                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------- |
| `board_id`, `element_id` | Primary key; foreign key to `board_elements` with `ON DELETE CASCADE`             |
| `run_id`      | New at every start; commands name it                                                          |
| `mode`        | `countdown` or `stopwatch`, as it was started                                                 |
| `state`       | `running` or `paused`                                                                         |
| `duration_ms` | Countdown: the time it was started with plus added minutes; null for a stopwatch              |
| `mark_at`     | Running countdown: when it ends. Running stopwatch: when it would have started had it never paused. Null while paused |
| `held_ms`     | Paused countdown: what is left. Paused stopwatch: what has elapsed. Null while running         |
| `updated_at`  | Last change                                                                                   |

No row means "reset": the element shows its set time, or 0:00. As with the board timer, "ended" is not stored.

_Alternative:_ keep the running state in the element's data, as the issue sketched. Rejected: every move or undo sends the whole data, so an undo after "Start" would stop the timer, a concurrent edit would overwrite a pause, and a duplicate or a template would copy a running clock. The server would have to patch every incoming timer element. Two kinds of state with two owners are simpler in two places.

_Alternative:_ one more column `timer jsonb` on `board_elements`. Rejected for the same reason a separate table is clearer: rows of `board_elements` are written by `put` as a whole.

**Migration number:** planned as `V10`; it became `V12` because #67 took `V10` and #72 took `V11` first. #44, #67 and #74 run in parallel; whichever of those adds a migration and merges second renumbers its file and runs `./mvnw clean verify` (a stale `target/classes` keeps the old file).

### 2. A pure `Stopwatch` next to `Countdown`

Server: `record Stopwatch(UUID run, State state, Instant since, Duration elapsed)` with `start(now)`, `pause(now)`, `resume(now)` and `elapsed(now)`, mirroring `Countdown`. A record `ElementTimer(UUID element, Countdown countdown, Stopwatch stopwatch)` holds one of the two. A repository `ElementTimers` reads all timers of a board, saves one, deletes one or several. `Countdown` is used as it is, with its limits (5 s to 3 h; "+1 min" refused above 3 h left, `invalid_timer`).

Browser: `frontend/src/timer/stopwatch.ts` with the type and `elapsed(stopwatch, serverNow)`; `useRemaining` gets a sibling `useElapsed`, or one hook for both, that re-renders on each full second and on `visibilitychange`. `format` and `spoken` are reused.

### 3. Messages

From the browser, editors and owner only (`forbidden` before anything is read):

```json
{ "type": "timer", "element": "<id>", "action": "start" | "pause" | "resume" | "reset" | "add",
  "run": "<uuid>" | null, "seq": 9 }
```

`run` is the run the sender saw, null when the timer was reset. A command whose `run` is not the current one changes nothing and the sender gets the current state, like a stale board timer command. `start` takes mode and set time from the element as stored, not from the message, and is allowed on a reset or ended timer; on a running or paused one it is stale by definition, so two starts at the same moment run once. `add` is for countdowns only. An `element` that is not a live timer of this board is `invalid_timer`. A message without `element` is the board timer as before.

To everybody, after every accepted change, at a countdown's end, and as the answer to a stale command (to the sender only):

```json
{ "type": "elementTimer", "element": "<id>", "by": "<connection>", "seq": 9, "now": 1765536000000,
  "timer": null | { "run": "…", "mode": "countdown", "state": "running" | "paused" | "ended",
                    "durationMs": 300000, "endsAt": 1765536300000, "remainingMs": 300000 }
               | { "run": "…", "mode": "stopwatch", "state": "running" | "paused",
                   "since": 1765535000000, "elapsedMs": 1000000 } }
```

`init` gets `elementTimers: [{ "element": "<id>", "timer": {…} }]`. Element timer commands do not call `changed()` and so do not touch "last worked on". As for the board timer, they are not in the outbox of `BoardSync`: a command made while disconnected is dropped with a notice.

### 4. Settings that reset, and deleting

In `put`, under the room's lock, for each incoming `timer` whose stored version had another `mode` or `seconds` and that has a running state, the row is deleted and everybody gets `elementTimer` with `timer: null`, after the `elements` message. This also holds for an undo that brings back an old set time. In `delete`, the rows of the deleted ids are deleted; no extra message, because the browsers drop the state of an element that is gone. A timer brought back by undo therefore shows its set time. The foreign key's cascade covers purged tombstones and deleted boards.

### 5. The end

Each room keeps its element timers in memory, read when the room is created and written through on every change, like the board timer. `tellTimerEnds` looks at them too: a running countdown that ended and whose run was not told yet is sent as `ended` to everybody; runs that ended before the room was created count as told. Element timers are not forgotten after an hour: they stay ended until somebody acts. The browser counts by itself too, and plays the sound on the first of its own count and the server's `ended`, once per run, only if it saw that run running, with the same `endSound` and mute preference as the board timer.

### 6. Drawing and controls

`ElementView` draws the box (the shape fill at 20 % over white, outline in the shape stroke colour, dark text), the label at the top in one line cut with an ellipsis, and the time below it, as large as the box allows, in tabular figures. The time is drawn by a small component that reads the timer's running state from the store and the server clock, so that only it re-renders each second, not the memoised element. The end colour is the red of lines; the end signal is a short pulse of the outline, left out with `prefers-reduced-motion: reduce`.

The buttons are an HTML overlay `TimerControls`, built like `ReactionChips`: one row at the bottom of each timer, moving and zooming with it, with real buttons for keyboard and screen readers. Below 64 pixels of height on the screen the row is left out. While a timer is being dragged or resized the row moves with it. "Time's up" is said once through the board's announcer.

The settings popover `TimerSettings` sits in the bar at the selection for a single selected timer, like the line options; double-click and Enter open it (timers have no text editor). Its changes go through the store as ordinary updates, one undo step per closed popover field.

### 7. Toolbar, pictures, copies

The tool "Timer" with key `C` and the clock icon of the set places a countdown of 5 minutes, colour white, no label; then the select tool is chosen again. `picture.ts` draws the box, the label and the set time (`0:00` for a stopwatch). Duplicate, copy and paste and templates copy element data only, so copies are reset. Timers are attachable like images (lines can be attached, docking points at the middle of the sides), so they can be part of a station diagram.

## Risks / Trade-offs

- [Two places for one element] → the running state is keyed by the element and removed with it; the browser drops it when the element goes away. Tests cover delete, undo and purge.
- [Many timers ending at once] → each run is told once; the sound plays once per run, so ten timers ending together chime ten times at once, which sounds like one.
- [Overlay buttons lie above other elements] → as with reaction chips; they are small, and a timer under another element is still reachable by keyboard.
- [Migration number collides with a parallel pull request] → noted in the proposal; the second to merge renumbers.

## Migration Plan

`V12__element_timers.sql` adds the table; no existing data changes. Rolling back the code leaves an unused table and timer elements that the old browser code does not know how to draw; before rolling back, delete the timer elements (`DELETE FROM board_elements WHERE type = 'timer'`), since the old server would refuse changes to them anyway. Older browsers open during the update ignore `elementTimer` messages until they reload.
