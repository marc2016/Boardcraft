# Design

## Context

Elements live in `board_elements`, one row per element. `BoardElements.put` replaces elements as a whole (upsert, version + 1) and `BoardElements.delete` turns them into tombstones, which are purged after 30 days. All element changes of a board go through these two methods from `BoardRooms` (messages `put`, `delete`, `todo`), inside `synchronized (room)`. `BoardCopies` fills a new board's rows directly. Undo and redo live in the browser store (`store.ts`) and are lost on reload. Since #89, moves are stored only when a gesture ends. `BoardImages.purge` removes images that no row of `board_elements` points to.

## Goals / Non-Goals

**Goals:** a server-side history of element changes that costs little per change, can be shown at any step within a second, and can be restored from.

**Non-Goals:** deleting a board's history on request (could follow later); history of reactions, parkings, timers, name or background; comparing two states side by side; a list of named versions ("save version as …"); history of boards before the deploy; following live changes inside the time machine.

## Decisions

### 1. A step stores whole elements, not a JSON patch

A step holds, for each element it touched, the element as stored after the change (`type`, `z`, `data`, `deleted`). That is the diff of the board at element level. A JSON patch inside an element would save a little more, but the protocol already sends and stores elements whole, elements are small (a note is a few hundred bytes), and a patch would need the previous state to be read inside the hot write path. Whole elements also make a step self-contained: applying it is "replace these elements".

### 2. Two tables

```
board_history_steps (board_id, seq bigint, kind text, account_id, at timestamptz, elements jsonb, PRIMARY KEY (board_id, seq))
board_history_frames (board_id, seq bigint, at timestamptz, elements jsonb, PRIMARY KEY (board_id, seq))
```

`seq` counts the steps of a board, starting at 1. `kind` is `change` or `gap` (decision 10). A frame with `seq = n` holds the live elements after step n (the first frame of a board has the `seq` of the step before its first step). Both reference `boards` with `ON DELETE CASCADE`.

Alternatives: one table with a kind column (mixes two very different row sizes); storing steps in `board_elements` with versions (changes the hot table and its queries everywhere).

### 3. Writing in the same transaction

`BoardElements.put` and `delete` already run in a transaction and return what they stored. A new `BoardHistory.record(boardId, accountId, stored)` writes one step from that list, within the same transaction, so a step exists exactly when the change does. Nothing is written when the stored list is empty (refused or no-op). The next `seq` is one more than the highest of the board. Changes of one board are already serialized by `synchronized (room)` on one server instance. Because guest notes, imports and several instances (#19) can also write, `record` takes a transaction-scoped advisory lock per board (`pg_advisory_xact_lock`) before it reads the next `seq`; that replaces the retry on a key conflict that was planned first, since a failed insert aborts the whole transaction in PostgreSQL.

Before the first step of a board, `record` writes a frame of the live elements as they were before the change. That gives old boards and copied boards their starting picture (spec: "The history starts with a full picture").

### 4. A frame every 200 steps

After a step whose `seq` is a multiple of 200, `record` writes a frame of the live elements. A board with the maximum of elements is then rebuilt from at most one frame plus 199 steps. Writing a frame reads all live elements once every 200 changes; that is cheap next to 200 writes. The number is a constant; tests can lower it.

### 5. Reading: frame plus steps, in pages

`GET /api/boards/{id}/history` returns the range (first and last `seq`, their times) and the people of the history (id → name), for members only, "not found" otherwise.

`GET /api/boards/{id}/history/steps?from=<seq>&to=<seq>` returns the nearest frame at or before `from` and the steps after it up to `to`, at most 1 000 steps per answer. The time machine loads the frame of the end first (fast first picture), then fetches pages as the slider moves, and keeps the pages it has. Replaying in the browser is a plain map update per step.

### 6. Folding old steps

A scheduled job (hourly, like the other cleanups) finds boards whose oldest step is older than 90 days. For each, it rebuilds the state at the newest step older than 90 days from frame plus steps, writes that as a frame, then deletes older steps and frames. States after the cut are unchanged because the new frame is exactly the state at the cut.

### 7. Images

`BoardImages.purge` keeps an image as long as any kept step or frame of its board has an element whose `data.image` is the image's id. The query uses `jsonb_path_exists` on the history tables of the board; the purge runs in batches of 100 already, so the extra lookup is bounded. `BoardImages.copy` stays as it is (it copies what is live), matching "a copy starts its own history".

### 8. Restore in the browser, as one gesture

Restoring does not need a server endpoint. The time machine knows the elements of the shown state and the live board; the store turns the difference into one undoable gesture: `put` with `restore: true` for elements to bring back or change, `delete` for elements not in the state. That reuses undo, conflict handling and broadcasting as they are, and the server records it as steps like any change. Elements whose tombstones were purged are created again, which `put` already does.

Alternative: a server endpoint `POST …/history/restore?seq=n`. It would be atomic for everybody, but bypasses the browser's undo stack, and the room would need a new path to push the result. Can be added later if one step for the whole restore matters; then it records one step.

### 9. Time machine view

The time machine is a mode of the board page (no route of its own): while it is open, the board page renders the existing `Canvas` with a second, frozen store filled from the replay instead of the live screen: no toolbar, no selection, panning and zooming kept. The live store and its connection keep running underneath, so leaving shows the live board at once and a restore goes through the live store. A bottom bar holds the slider (by step, with day marks), Play/Pause, Step back/forward, speed (1×, 4×, 16×; 1× is about three steps per second) and "who, when". The elements of the shown step are marked with the selection outline (the store's `mark`, which the person cannot change on the frozen store). "Restore this state" sits in the bar for owners and editors and asks for confirmation. "Back to the board" leaves it.

### 10. Switches: instance and board

The instance switch is a key `board_history` in the existing `instance_settings` table, read through `InstanceSettings` like `registration_open` (missing = on). The board switch is a new column `boards.history boolean NOT NULL DEFAULT true`, changed by the owner through the board settings endpoint (`PATCH /api/boards/{id}`, owner only for this field). `BoardHistory.before` reads both before a change, together with the board's last `seq` in one query (plus the instance key); caching them in the room was left out as not worth its invalidation for one indexed read per change. The board switch has its own endpoint `PUT /api/boards/{id}/history` (owner only) rather than a field of `PATCH /api/boards/{id}`; `GET /api/boards/{id}` returns `history` and `historyAvailable`. Copies and templates get the default (on).

Off deletes nothing: the history is only hidden and ages out with the 90-day fold. To keep the replay correct across a pause, a column `boards.history_gap boolean NOT NULL DEFAULT false` is set when history is switched on again (for one board, or with one `UPDATE` for all boards when the administrator switches the instance on). The next change on such a board, if it already has history, first writes a step of kind `gap` holding all live elements as they are before that change, then clears the flag. Replaying a `gap` step replaces the whole board, so elements deleted during the pause disappear correctly without tombstones. The time machine labels a `gap` step as "while history was off". A board without any history simply starts with its frame.

Alternatives: deleting the history when switched off (irreversible, and a mis-click by the owner would lose it; an explicit "Delete history" can be added later); replaying across a pause without a gap step (wrong states).

The history endpoints answer "not found" for a board whose history is off and "history_off" when the instance switch is off; the board page gets both flags with the board so the menu can hide the entry.

## Risks / Trade-offs

- [Storage grows with activity] → 90-day folding; positions are stored per gesture only; a busy board of 10 000 changes with 500-byte elements is in the order of tens of MB at worst, mostly far less. Watch the table size in the admin cockpit later (#95).
- [Extra write per change] → one insert in the same transaction; measure with the existing backend tests and a load check of 1 000 puts.
- [Restore made of many steps] → the restore is one gesture in the browser and one undo; if the server splits it into several `put`/`delete` messages it becomes two steps in the history. Accepted; the time machine labels them by person and time, which reads fine.
- [Several server instances (#19)] → `seq` race prevented by the per-board advisory lock; the rooms are per instance today anyway.
- [Image cleanup gets slower] → bounded by batch size; index on `board_history_steps (board_id)` exists through the key.

## Migration Plan

One Flyway migration adds both tables. No backfill: a board's history begins at its first change after the deploy. Rollback: the old version ignores the tables; dropping them removes the history and nothing else.

## Open Questions

- Day marks on the slider or a list of "sessions" (gaps of more than an hour)? Left out of the first version: the bar shows the person and the time of each step.
