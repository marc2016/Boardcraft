# Tasks

## 1. Inbox element and its state on the server

- [ ] 1.1 Migration `note_inboxes` (next free V number) with token unique, FK to `board_elements` on delete cascade; verify with `./mvnw verify` (Flyway runs in the Testcontainers tests).
- [ ] 1.2 `ElementCheck`: type `inbox` (`x, y, w, h, label ≤ 80, color` from shape colours, minimum size one cell plus header) and optional `guest ≤ 40` on notes; unit tests for valid, too long and wrong values.
- [ ] 1.3 `NoteInboxes` repository: open (new token, closes_at, received 0), close, of(board), byToken, raise received; repository test incl. cascade on element delete.
- [ ] 1.4 `BoardRooms`: `inbox` message (editor only, durations 30/120/1440), broadcast `inbox`, open inboxes in `init`, drop the row on element delete, close expired inboxes in the one-second task; socket tests for viewer refused, open, close, expiry, undo brings it back closed, duplicate board gives closed inbox.

## 2. Guest endpoint, placement and limits

- [ ] 2.1 `BoardRooms.addGuestNote`: lock per board with or without a room, free-cell search, growing the inbox, z on top, element limit, broadcast with `by: "guest"`; tests for first cell, cell freed by a move, full zone grows, no room open.
- [ ] 2.2 `GuestLimits` (device 10/min, address 30/min, sweep) with a clock-driven unit test.
- [ ] 2.3 `GuestInboxController` `GET /api/guest/inboxes/{token}` and `POST …/notes`; permit `/api/guest/**` in `SecurityConfiguration`, keep CSRF; MockMvc tests for every answer code and that nothing beyond board name and label is returned; `received` cap 300.
- [ ] 2.4 Update the API section of the docs (`docs/`) with the guest endpoint and its limits; check by reading the rendered page.

## 3. Inbox on the board

- [ ] 3.1 Model: `InboxElement`, sizes and defaults, `guest` on `NoteData`; sync treats `by: "guest"` as remote and keeps it out of undo; unit tests in `model`/`sync`/`store` tests.
- [ ] 3.2 Add `uqr` and an `InboxQr` SVG component; unit test that the path is stable for a fixed URL.
- [ ] 3.3 `InboxView`: frame, label editing like parking lots, QR area with "Closed" state, time left, landing zone grid lines; note view prints `guest` small at the bottom; component tests.
- [ ] 3.4 Toolbar tool "Note inbox" and selection-bar control "Open for guests" (30 min, 2 h default, 1 day), "Close", "Copy link"; hidden for viewers; component tests.
- [ ] 3.5 e2e (mocked backend): place an inbox, open it, see QR and time, receive a `guest` elements message and see the note in the zone, viewer cannot open; touch project runs the same spec.

## 4. Guest page on the phone

- [ ] 4.1 Route `/g/:token` outside `RequireAccount` with its own layout; closed/unknown state; component tests.
- [ ] 4.2 Name prompt (optional, remembered), colour row, stack, textarea with 500 counter, "Send", sent counter, error messages per answer code, keyboard and reduced motion; component tests.
- [ ] 4.3 e2e on the phone projects (mocked backend): send a note, error on closed inbox keeps the text, too fast message; axe check on the page.

## 5. End-to-end check

- [ ] 5.1 Real app check with two browsers: an editor opens an inbox, a second browser without sign-in opens the link at phone size and sends three notes; they land side by side live; closing makes the link answer closed. Record screenshots in the PR.
- [ ] 5.2 `openspec validate add-qr-guest-notes --strict` and `scripts/check-openspec-issues.sh` pass.

## Workflow follow-up

- Archive the change and open the PR with `Closes #114`.
