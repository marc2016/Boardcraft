# Design: Send sticky notes from a phone by scanning a QR code

## Context

See proposal.md for why. What the change builds on:

- Elements live in `board_elements` (`BoardElements`), checked by `ElementCheck`, and are changed and broadcast only through `BoardRooms`, which holds a `Room` per board with open connections. `updated_by` may be null.
- Server state that must not travel with an element's data (copies, templates, undo) already lives in side tables keyed by `(board_id, element_id)` with `ON DELETE CASCADE`: `element_timers` (V12), `element_parkings` (V11). Their state reaches browsers in the `init` message and in messages of their own.
- `InviteLinks` makes 32-byte random URL-safe tokens and builds links from the configured base URL. All of `/api/**` needs a signed-in user except `/api/info`, `/api/session` and `/api/auth/**`. CSRF uses the cookie repository; `forward-headers-strategy: native`.
- Touch support (#38) gives the phone layout and touch e2e projects.

## Goals / Non-Goals

**Goals:**
- A guest path that can do exactly one thing, add a note to one open inbox, and nothing else.
- Placement done by the server, so that notes from many phones at once never land on top of each other.

**Non-Goals:**
- Guests as members or anything like #13; a moderation queue; images or ink from the phone.
- Rate limits shared between several server instances (#19); the limiter is per instance.

## Decisions

### 1. Element type `inbox`, state in a side table
Element data holds only what is copied with it: `x, y, w, h, label, color`. Whether it is open lives in a new table `note_inboxes (board_id, element_id, token, opened_by, opened_at, closes_at, received)` with a unique token and a foreign key to `board_elements` with `ON DELETE CASCADE`, like `element_timers`. An inbox is open when it has a row and `closes_at` lies ahead.
- Because the row is not in the data, duplicating, pasting, templates and board copies give closed inboxes for free, and undo after delete brings it back closed (the delete path drops the row as it does for timers).
- Alternative: token in element data. Rejected: it would leak into copies, templates and the history, and a viewer could not be told apart from an editor when choosing what to send.

### 2. Opening and closing over the WebSocket
A new message `inbox` with `{ element, open: minutes | false }`, editor only, like `timer`. Opening always draws a new token (so reopening ends old photos of the code) and resets `received`. The room broadcasts `inbox` with `{ element, url, closesAt }` or `{ element, closed: true }` to all members; `init` carries the open inboxes of the board. The existing one-second scheduled task that tells timer ends also closes inboxes whose time ran out and tells the room. Durations are 30, 120 and 1440 minutes; the server refuses others.

### 3. Public endpoint `/api/guest/inboxes/{token}`
- `GET` answers `{ board, label }` for an open inbox, `404 closed` for anything else (closed, expired, deleted, unknown: one answer, so links cannot be probed).
- `POST …/notes` with `{ text, color, name, device }` adds a note. It runs in a new `GuestNotes` service and hands the placement to `BoardRooms`.
- `SecurityConfiguration` permits `/api/guest/**`. CSRF stays on: the guest page first calls `GET /api/session` (already public) for the XSRF cookie, as the app does.
- The controller answers without any board id, member or element besides the label.

### 4. Placement by the server, under the room's lock
`BoardRooms.addGuestNote(boardId, elementId, note)` takes the room's lock (or a per-board lock object when nobody has the board open), then:
1. reads the inbox element and the live notes whose top-left corner lies in its landing zone (one SQL query on `data->>'x'`, `data->>'y'`, `type = 'note'`);
2. picks the first free cell row by row; a cell is free when no note's box overlaps it;
3. if none is free, puts the inbox again with `h` one row taller;
4. puts the note with `z` above the highest z of the board and `updated_by` null, checks the board's element limit, and broadcasts `elements` with `by: "guest"`.
The grid: header strip of 200 px at the top for label and QR code, then cells of `NOTE_SIZE` (168) plus a 16 px gap. A new inbox is 4 cells wide and 2 rows high. Browsers treat `by: "guest"` as a remote change, so it never enters an undo history.
- Alternative: let the first member's browser place notes. Rejected: needs somebody online and races between browsers.

### 5. Guest name on notes
Note data gains an optional `guest` string (≤ 40 chars) that `ElementCheck.note` keeps and the note view prints small at the bottom. Members cannot set it from the board UI, but edits keep it because the store keeps unknown-to-the-editor fields of data.

### 6. Limits
An in-memory `GuestLimits` with sliding one-minute windows: 10 per `device` (a random id the page keeps in `localStorage`) and 30 per client address (as resolved through the configured forward headers). Entries older than a minute are dropped by a scheduled sweep. `received` is raised in the same transaction as the insert and checked against 300. Text 1–500 chars, colour one of the six note colours. Answers: `429 too_fast`, `409 inbox_full`, `404 closed`, `400 invalid_note`, `409 board_full`.
- The device id is easy to change, so the address limit is the real fence; the device limit keeps one phone in a shared network from using up the room's share.

### 7. QR code in the browser
A small MIT library (`uqr`, no dependencies) turns the URL into a module matrix; the inbox view draws it as one SVG path inside the element, so it stays sharp at every zoom, in board previews and later in PDF export (#65). Black on white with a quiet zone, whatever the inbox colour, so phones can read it.
- Alternative: an image from the server. Rejected: one more endpoint that must know who may see the token.

### 8. Phone page at `/g/:token`
A route outside `RequireAccount` and outside the app shell, with its own small layout. It loads `GET /api/session`, then the inbox. Name prompt once (stored in `localStorage`), colour row, a stack drawn as three offset notes, `textarea` with counter, "Send". The send animation reuses the motion tokens and honours reduced motion. Signed-in members who open the link see the same page.

## Risks / Trade-offs

- [Spam from a room full of phones, or a leaked photo of the code] → time-limited openings, per-opening cap, close and reopen gives a new link, notes are ordinary notes editors can delete with the bin or a selection.
- [Abuse through text content] → no moderation in this change; noted as follow-up if Marc wants a queue.
- [Rate limits per instance only] → acceptable while Boardcraft runs one instance; #19 must revisit.
- [Placement query on big boards] → only notes in the zone are read, with the existing element cap of 5,000.
- [Guest notes have no author account] → `updated_by` null is already allowed; the board's "last edited by" is not touched by guests.

## Migration Plan

One new Flyway migration (next free number, today V13) creating `note_inboxes`. Nothing to backfill. Rolling back the app leaves an unused table and `inbox` elements that older clients do not know; the server of that version would refuse to store them again, which is acceptable for a rollback.
