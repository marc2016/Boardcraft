# Design

## Context

A board's live connection runs through `BoardRooms`: one room per open board, in the memory of the process, that takes messages one after the other under the room's lock, stores what needs storing and sends it to every connection. A room is given up when its last connection leaves. The browser keeps the board in `BoardStore` and talks to the room through `BoardSync`, which pings every 25 seconds. Rooms already exist only in one process, so everybody on a board is connected to the same server.

The timer element (#71) needs the same running state, the same countdown and the same end sound, and the cursor parking lot (#72) may later react to a timer starting. This change builds only the board timer, but puts the parts that #71 will reuse where #71 can take them without moving code.

## Goals / Non-Goals

**Goals:**

- One countdown state, written once on each side, that the board timer uses now and that a timer element can store in its data later.
- The server's clock leads: browsers never compute the end from their own clock alone.
- The end reaches background tabs on time.

**Non-Goals:**

- Stopwatch mode, several board timers, timers in elements (#71).
- Any link between timers and parking lots (#72).
- Running across several server processes; rooms do not do that either.

## Decisions

### 1. The state is stored in the database, one row per board

A table `board_timers` (migration `V7__board_timers.sql`):

| Column        | Meaning                                                                          |
| ------------- | -------------------------------------------------------------------------------- |
| `board_id`    | Primary key, references `boards` with `ON DELETE CASCADE`                       |
| `run_id`      | A new UUID at every start; commands name it                                      |
| `state`       | `running` or `paused`                                                            |
| `duration_ms` | The time it was started with, plus added minutes                                 |
| `ends_at`     | For `running`: when it ends, by the server's clock                               |
| `remaining_ms`| For `paused`: what is left                                                       |
| `started_by`  | Account, `ON DELETE SET NULL`; the name is read with the timer, like reactions   |
| `updated_at`  | Last change                                                                      |

"Ended" is not stored: a running timer whose `ends_at` lies in the past has ended. So nothing has to be written at the end, and a timer that ran out while nobody was on the board is right when somebody comes back.

_Alternative:_ keep the timer in the room's memory. Rejected because a room is given up when the last person leaves, which happens in a short break of a workshop, and because `update.sh` restarts the server; both would lose the timer.

### 2. A pure `Countdown` on each side

Server: a record `Countdown(UUID run, State state, Duration duration, Instant endsAt, Duration remaining)` in `app.boardcraft.whiteboard` with `start(duration, now)`, `pause(now)`, `resume(now)`, `add(duration, now)`, `remaining(now)` and `ended(now)`. It knows no database and no board. `BoardTimers` (the repository) reads and writes it for a board; #71 will put the same fields into a timer element's data and use the same transitions. Limits: 5 seconds to 3 hours at start, and "+1 min" is refused when it would make more than 3 hours left (`invalid_timer`). "+1 min" on an ended timer resumes it with one minute and keeps `run` and the starter, so the island stays where it was.

Browser: `frontend/src/timer/countdown.ts` mirrors it as a type with `remaining(countdown, serverNow)` and `format(ms)` (`m:ss`, `h:mm:ss` from an hour). Commands are not computed in the browser; it shows what the server sent. The folder `frontend/src/timer/` holds everything #71 will share: the countdown, the server clock and the end sound.

### 3. Messages

From the browser, editors and owner only (`forbidden` otherwise, before anything is read):

```json
{ "type": "timer", "action": "start", "seconds": 300, "seq": 7 }
{ "type": "timer", "action": "pause" | "resume" | "add" | "stop", "run": "<uuid>", "seq": 8 }
```

To everybody, after every accepted change and at the end:

```json
{ "type": "timer", "by": "<connection>", "seq": 8, "now": 1765536000000,
  "timer": null | { "run": "…", "state": "running" | "paused" | "ended",
                    "durationMs": 300000, "endsAt": 1765536300000, "remainingMs": 300000,
                    "startedBy": { "accountId": "…", "name": "Anna" } } }
```

`init` gets `timer` and `now`, `pong` gets `now`. All timer commands run under the room's lock, so two starts at the same moment are ordered: the second finds a timer and gets `refused` with `timer_exists` and then the current timer. A command whose `run` is not the current one changes nothing and the sender gets the current timer, so it ends right. Timer commands do not call `changed()` and so do not touch "last worked on". They are not in the outbox of `BoardSync`: a timer command made while disconnected is dropped with a short notice, because playing a stale "pause" later would be wrong.

_Alternative:_ REST endpoints for the commands. Rejected: everything else on the board goes through the room, and the room is where the order is decided.

### 4. Server time in the browser

`frontend/src/timer/serverClock.ts` keeps `offset = serverNow - localNow`. `init` gives a first value (`now` against the time of receipt). Each `ping` remembers when it was sent; on `pong` the offset is `now - (sent + received) / 2`, and the sample with the shortest round trip of the last five wins. Local times come from `performance.timeOrigin + performance.now()`, so a change of the computer's clock during a session does not move the timer. One second of agreement is the goal; a round trip on a normal connection is far below that.

### 5. The end: the server tells, the browser also counts

Each room keeps its board's timer in memory, read from the database when the room is created and written through on every change. A scheduled job looks at the open rooms every second: when a running timer has ended and its end was not told yet, it sends the timer as `ended` to everybody. So the end reaches browsers at most a second late, and a server restart needs nothing: the new room reads the timer again. A timer that already ended when its room is created counts as told, because nobody there saw it run.

_Alternative:_ a task per timer on Spring's `TaskScheduler` at `ends_at`, as first planned. Dropped while building: it would run on the real clock while the rest of the server, and its tests, use the application's `Clock`, and it would need cancelling and rescheduling on every change. A one-second look at the open rooms is simpler and costs nothing worth measuring.

The browser counts down by itself with a timer aligned to the next full second and shows `0:00` and "Time's up" when its count reaches the end. The sound plays on whichever comes first, its own count or the server's `ended` message, once per `run` and only if the browser saw the timer running. Background tabs throttle timers to a minute or more, but WebSocket messages still arrive at once, so the server's message makes the end sound in a background tab on time.

The same job forgets a timer one hour after its end: the row is deleted and everybody gets `timer: null`. The hourly `purgeTombstones` job also deletes rows ended more than an hour ago, for boards nobody had open.

### 6. The sound

`frontend/src/timer/endSound.ts` makes a short two-note chime with the Web Audio API (two sine tones with a soft fade, about one second, quiet). No audio file is added. Browsers allow sound only after a gesture on the page, so the board screen creates and resumes the `AudioContext` on the first pointer or key press; without one, only the visible signal shows. Muting is a browser preference in `localStorage` (`boardcraft.timerSound`, `on`/`off`), like the pen style and snapping.

### 7. The island

`TimerIsland.tsx` sits at the top right, below the people island; where the toolbar lies at the top, or on a phone where the history island lies below the board island, it moves one row lower. The error island moves below it while a timer is shown. The top centre was planned first, but between the board island and the people island there is too little room below about 1300 px. The time is in tabular figures and has a spoken label ("4 minutes 5 seconds left"), but is no live region; "Time's up" is said once through the board's announcer, never every second. A refused timer command is shown in the error island and, unlike a refused change, does not reconnect the board. The end signal is the end colour and a short pulse; with `prefers-reduced-motion: reduce` the pulse is left out. The start dialog is a small `Dialog` opened from "Timer" in the board menu, like "Rename"; "Timer" is left out of the menu while a timer exists.

### 8. What #71 and #72 will hook into

- #71 stores `Countdown` fields in the element's data, reuses `Countdown`'s transitions on the server, the end job (looking at timer elements as well as the board's timer), `countdown.ts`, `serverClock.ts` and `endSound.ts`. Its commands can be the same `timer` message with an `element` field.
- #72 can react to an accepted `start` in `BoardRooms`; nothing is prepared beyond that one place.

## Risks / Trade-offs

- [A sound that is not wanted in a meeting] → muting per person, kept across boards; quiet chime by default.
- [No sound because the person never touched the page] → the visible signal always shows; the island says "Sound on" only as a choice, not a promise.
- [End told up to a second late] → browsers count down by themselves and show the end on time; the server's word only matters for tabs in the background, where a second does not.
- [Clock offset from one slow round trip] → shortest of the last five samples wins.
- [Rooms in one process only] → as for everything else on a board; documented, not changed.

## Migration Plan

`V7__board_timers.sql` adds the table; no existing data changes. Rolling back the code leaves an unused table, which can be dropped by hand. Older browsers that do not know `timer` messages ignore them, so a page that was open during the update keeps working until it reloads.
