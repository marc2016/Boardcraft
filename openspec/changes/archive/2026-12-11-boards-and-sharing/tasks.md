# Tasks

"The server checks" means `./mvnw verify` in `backend/`. "The web app checks" means `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run test` and `npm run build` in `frontend/`.

## 1. Server: boards

- [x] 1.1 Add `V3__boards.sql` with the tables `boards`, `folders`, `board_members` and `board_invite_links` as described in design.md, including the index that allows one owner per board. Done when the migration test lists version 3 and the server checks pass.
- [x] 1.2 Add creating, listing, reading, renaming and filing boards, folders with create, rename and delete, and `BoardAccess` as the one place that decides who may do what. Done when integration tests cover: creating with valid and invalid names, the overview of two people, the same "not found" for strangers, administrators and unknown ids, renaming by role, personal filing, and deleting a folder that holds boards.
- [x] 1.3 Record work and openings: `last_edited_*` on create and rename, `POST /api/boards/{id}/opened` for `last_opened_*` and the person's own `last_opened_at`. Done when tests show that opening changes the details and that reading the details does not.
- [x] 1.4 Add the trash: delete, list, restore, delete for good, and the hourly purge after 30 days. Done when tests cover each of them, a deleted board being "not found" for its members, and the purge with a moved clock.

## 2. Server: sharing

- [x] 2.1 Add members by email address, change roles, remove members and leave. Done when tests cover every scenario of "Adding members directly" and "Changing and removing members", the fixed owner, and email addresses being left out for members who are not the owner.
- [x] 2.2 Add invite links: create (one per role), list for the owner, revoke, describe and accept. Done when tests cover every scenario of "Invite links", "Joining through an invite link" and "Revoking an invite link", and that describing an invitation changes nothing.
- [x] 2.3 Check the rules of the API for the new addresses. Done when tests show that every new address refuses a request without a session with `not_signed_in` and a changing request without the CSRF token.

## 3. Web app: overview

- [x] 3.1 Add the API calls and types for boards, folders, trash, members, links and invitations, and a context inside the shell that holds the overview and reloads it after changes. Done when unit tests cover loading, a failed load with a way to retry, and a reload after a change.
- [x] 3.2 Build the overview at the application root with board tiles, folder tiles, the path line, the search field, the buttons "New board" and "New folder" and the empty states; remove the start page. Done when unit tests cover every scenario of "Overview of boards", "Search" and "Folders" that the web app decides.
- [x] 3.3 Add the views "Recent", "Shared with me" and the folder view, and the sidebar entries including "Trash". Done when unit tests cover the scenarios of "Views of the overview" and "Navigation entries".
- [x] 3.4 Add the board menu with rename, move to folder, settings, delete and leave, each with its dialog. Done when unit tests cover the entries per role, each action reaching the server, and use by keyboard.
- [x] 3.5 Build the view "Trash" with restore and delete for good. Done when unit tests cover listing with the day of deletion, restoring, and deleting for good after confirming.

## 4. Web app: board, settings dialog and invitations

- [x] 4.1 Add the page of a board at `/b/<id>` with name, role, "Share" and the note about the canvas; it reports the opening. Done when unit tests cover a member, "Board not found", and the report of the opening.
- [x] 4.2 Build the board settings dialog, graded by role: name, members, adding by email address, role control, remove, invite links with copy and revoke, details, delete. Done when unit tests cover every scenario of "Board settings dialog" and "Board settings are graded by role", and the message for an address without an account.
- [x] 4.3 Add the page for invite links at `/join/<token>`, and return to the requested address after registering as well as after signing in. Done when unit tests cover joining, a link that is no longer valid, a member who already has the role, and the way through sign-in and through registration.
- [x] 4.4 Move the version display to a section "About" of the settings page. Done when a unit test finds the version there and the sign-in page still shows it.

## 5. Web app: end-to-end and appearance

- [x] 5.1 Extend the mocked API of the end-to-end tests with boards and replace the tests of the start page by tests of the overview: tiles, a folder, the menu, the settings dialog, the page of a board. Done when `npx playwright test` passes.
- [x] 5.2 Extend the contrast and keyboard tests to the overview, an open board menu and the settings dialog, in both appearances. Done when they pass.

## 6. Composition and documentation

- [x] 6.1 Extend `scripts/smoke-test.sh`: through the frontend, create a board, read the overview, and check that a second account gets "not found" for it. Done when the script passes against locally built images.
- [x] 6.2 Update README and website: status, features, roadmap (Boards and sharing done), and retake the pictures with `npm run screenshots` so they show the overview. Done when both describe what exists and the pictures show the overview.
- [x] 6.3 Run the server checks, the web app checks and the end-to-end tests once more on the final state, and walk through the change in a real browser against the running server: create a board and a folder, share by link with a second account, rename as editor, delete and restore. Done when everything passes and the result is noted here.
  - Result (2026-12-11): server checks pass (`./mvnw verify`, 135 tests); web app checks pass (lint, types, formatting, 159 unit tests, build); 175 end-to-end tests pass; the smoke test passes against locally built images, including the new part for boards. Walk in Chromium against the built images with a real database and two accounts: Ada registered, created a folder and a board, moved the board into the folder (the folder page survived a reload) and created an invite link for editors; Grace saw no boards, opened the link, was shown board and owner, joined and landed on the page of the board; she renamed it, found it under "Shared with me" and was not offered "Delete"; Ada saw the new name in her folder and Grace as the last to work on it, and made her a viewer, after which Grace was no longer offered "Rename"; Ada deleted the board, Grace found it gone, Ada restored it from the trash and Grace had it back with her access; Grace left the board; the settings page shows the version under "About". No errors in the browser console apart from the expected "not found" for the deleted board.
