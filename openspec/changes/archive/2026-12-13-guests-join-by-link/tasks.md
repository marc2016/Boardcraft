# Tasks

## 1. Data and settings

- [x] 1.1 Migration (next free V number): `board_guest_links`, `board_guests`, `board_history.guest_name`; verify with `./mvnw verify`.
- [x] 1.2 `InstanceSettings.guestLinks()` off unless switched on; admin settings endpoint and log entry; tests.

## 2. Guest links on the server

- [x] 2.1 `GuestLinks` service: create (one per role, lifetime), revoke, list with guests, remove guest, validity (row, ends_at, trash, flag), join (name 1–40, cookie value, hashed secret), resolve cookie; repository tests incl. cascade and expiry with a fixed clock.
- [x] 2.2 Owner endpoints `/api/boards/{id}/guest-links`, `/api/boards/{id}/guests/{guestId}`; board details gain `guestLinks` and `guestLinksAvailable` for the owner only; MockMvc tests for every role.
- [x] 2.3 Public `GuestBoardController` under `/api/guest/boards/{token}` (link, join, board, images) and `GuestJoinLimits` (20 per address per 10 min); tests that nothing beyond name and role leaks before joining, and that images of other boards are refused.
- [x] 2.4 Test: a request with only a guest cookie is refused on `/api/boards`, `/api/account` and `/ws/boards/{id}`.

## 3. Guests on the live board

- [x] 3.1 Socket path `/ws/guest/{token}` with origin, cookie, validity and 30-guest checks; `BoardRooms.joinGuest`, connections without an account, `guest: true` in person payloads.
- [x] 3.2 Allow-list of message types for guests (view vs edit link); history gets the guest name; socket tests that send every refused type as a guest and see nothing change.
- [x] 3.3 Immediate recheck on revoke, guest removal, flag change, trash; expiry by the minute recheck; tests.

## 4. Web app

- [x] 4.1 Route `/guest/:token`: link page with board name, role, name field (remembered), join, invalid and too-many states.
- [x] 4.2 `BoardScreen` guest mode: socket address, hidden controls, view link without editing tools, end-of-access screen.
- [x] 4.3 "Guest" tag in the people island and history.
- [x] 4.4 Board settings: guest links section (role, lifetime, copy, revoke) and guests with "Remove"; admin switch.
- [x] 4.5 Texts in all eight languages; check the new screens in German.
- [x] 4.6 e2e (mocked backend): join as guest with edit and view link, hidden controls, owner creates and revokes a link, admin switch.

## 5. Check

- [x] 5.1 Real app with two browsers: owner creates an edit link, a second browser without sign-in joins, both edit live; revoking takes the guest off. Screenshots for the PR.
- [x] 5.2 README section on guest links; `openspec validate guests-join-by-link --strict` and `scripts/check-openspec-issues.sh` pass.
