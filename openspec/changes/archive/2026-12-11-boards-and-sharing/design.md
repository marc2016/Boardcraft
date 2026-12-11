# Design

## Context

See proposal.md for the motivation. After `user-auth` the server knows accounts and guards everything under `/api` except the sign-in endpoints; the web app shows its pages inside the shell to signed-in users only. There is nothing to open yet: the application root shows a start page with the product name and the version.

Constraints:

- The owner did not answer the open points of the proposal and asked for the implementation to continue. The assumptions in proposal.md are the basis; the design keeps each of them easy to change.
- A board has no content before `realtime-whiteboard`. This change must not invent a content format, but must leave the places where content will attach: the page of a board, the preview on a tile, "last worked on".
- The end-to-end tests of the web app run against a mocked API; the server has integration tests against a real PostgreSQL.

## Goals / Non-Goals

**Goals**

- One access check that every later board request (content, WebSocket) can reuse.
- An overview that stays one request: everything a person files and sees comes from one answer.
- Sharing that never works without an account, and never tells an outsider whether a board exists.

**Non-Goals**

- Board content, previews, duplicating a board (all `realtime-whiteboard`).
- Transferring ownership, more than one owner, shared folders, folders in folders, guests.
- Notifying people by email that they were added to a board.
- Paging the overview. An account with thousands of boards is not expected yet.

## Decisions

### Membership is the only source of access

`board_members (board_id, account_id, role)` holds one row per person and board, the owner included, with `role` one of `owner`, `editor`, `viewer`. A partial unique index allows exactly one `owner` row per board. Every request for a board goes through `BoardAccess.require(boardId, accountId, minimumRole)`, which loads the membership row and the board in one query.

- No membership, an unknown id, a malformed id and a board in the trash of somebody else all answer `404 not_found`, so the API does not reveal which boards exist.
- A member whose role is too low gets `403 forbidden`.
- Administrators of the instance have no special access to boards. Administration is about accounts.

*Alternative considered*: an `owner_id` column on `boards` plus members for everyone else. Rejected: every access query would need two branches, and handing a board over later would mean moving data between two places.

### Personal filing lives on the membership row

`folders (id, account_id, name)` belong to one account. Which folder a board is in is `board_members.folder_id`, so two members file the same board differently, and removing a member removes the filing with it. Deleting a folder sets `folder_id` to null (`ON DELETE SET NULL`): its boards return to the top level and nothing is lost. Folders hold boards only, not folders.

The same row carries `last_opened_at` of that person, which orders the "Recent" view.

### One request for the overview, views are filters in the web app

`GET /api/boards` answers `{boards, folders}` with every board the person is a member of and every folder of the person. "All boards", a folder, "Recent", "Shared with me" and the search are filters and orders over this one answer in the web app:

- **All boards**: folders first (by name), then the boards that are in no folder, newest work first.
- **Folder**: the boards filed in it.
- **Recent**: boards the person opened, latest first, at most 12, regardless of folder.
- **Shared with me**: boards where the person is not the owner, regardless of folder.
- **Search**: a field above the tiles that narrows the boards of the current view by name; in "All boards" it searches the boards in folders too and hides the folders.

The web app keeps the answer in a context inside the shell and reloads it after each change it makes. The trash is a request of its own (`GET /api/boards/trash`), because it holds what the overview must not show.

*Alternative considered*: one endpoint per view with filtering and search on the server. Rejected for now: four endpoints and their tests for data that fits in one answer.

### Trash: a mark on the board, purged by a timer

Deleting sets `boards.deleted_at`. A board with that mark is invisible to all its members in every request except the owner's trash, where the owner restores it (`deleted_at` back to null, members and filing untouched) or deletes it for good. `BoardPurge` runs every hour and at start, and deletes boards whose mark is older than 30 days; members and links go with them through `ON DELETE CASCADE`. The answer of the trash names the day each board will be deleted.

Only the owner deletes. Other members get "Leave board" in the same place of the menu, which removes their own membership.

### Invite links: one per role, stored readable, joined by a button

A board has at most one active link per role (`editor`, `viewer`); creating a second for the same role answers with the existing one. The address is `<public address>/join/<token>` with a random 32-byte token.

- **The token is stored as it is, not hashed**, so the owner can copy the link again later, which is what the settings dialog is for. This differs from password reset links on purpose: a reset link gives access to an account and is used once, an invite link gives access to one board whose content lies in the same database anyway, is used many times, and still requires an account.
- **Joining takes a request that changes something.** `GET /api/invitations/{token}` only describes the invitation (board name, owner name, role, and the role the person already has). `POST /api/invitations/{token}/accept` makes the person a member. The page at `/join/<token>` shows the description and one button. Opening an address therefore never changes anything, and a link placed in an image tag or pre-fetched by a mail program does nothing.
- Joining never lowers a role: a member who opens a link of a lower or equal role keeps theirs; a viewer who uses an editor link becomes editor.
- Revoking deletes the link. An unknown or revoked token, and a link of a board in the trash, answer `404 invitation_invalid`.
- A person who is not signed in is led to the sign-in page by the existing guard and returns to `/join/<token>` afterwards; the same holds for registering first.

*Alternative considered*: hashed tokens shown once. Rejected: the owner would have to revoke and recreate the link to send it to a second person, which cuts off everyone who has not joined yet.

### Members are added by email address

The owner types the email address of an existing account and picks a role. An address without an account answers `404 no_such_account`, and the dialog suggests sending an invite link instead. This lets a signed-in person test whether an address has an account; that is accepted for a self-hosted instance whose members know each other, and it is the price of not offering a list of all accounts to pick from. Email addresses of the other members are part of the answer for the owner only; everyone else sees names and roles.

### "Last worked on" and "last on it"

`boards.last_edited_at/by` are set when the board is created and renamed, and will be set by changes to its content. `boards.last_opened_at/by` are set by `POST /api/boards/{id}/opened`, which the page of a board sends when it is shown; reading a board's details for the settings dialog does not count as opening. Both `…_by` columns are `ON DELETE SET NULL`, so the facts survive an account.

### The page of a board is a placeholder with the right address

`/b/<id>` is the address a board keeps. In this change the page shows the name, the person's role, the "Share" button that opens the settings dialog, and a note that the canvas follows. It reports the opening. An id the person has no access to shows "Board not found" inside the shell.

### The settings dialog is one component with graded controls

The same dialog opens from the tile menu, from the trash-free views and from the "Share" button. It loads `GET /api/boards/{id}`, whose answer carries `role`; controls the role does not allow are not rendered rather than disabled: viewers get the name as text, editors a field, the owner additionally the member controls, the invite links and "Delete board". The server enforces the same rules independently.

### Dialogs are denser than other floating surfaces

With the glass look a tile is translucent over the dotted backdrop, which is light everywhere. A dialog lies over the dimmed page instead, and the narrow navigation over the blue "New board" button; at the opacity of a tile, red text in a dialog fell to 3.5:1. Dialogs and the narrow navigation therefore use a second token, `--surface-raised` (80 % white behind the blur, 92 % without `backdrop-filter`, opaque with the glass look off), through the utility `surface-raised`. Tiles, cards and the sidebar keep `--surface`.

Failure messages of a page (overview, trash, board page) sit on a surface of their own rather than directly on the backdrop, because the destructive colour does not reach 3:1 for its icon on the dots.

The contrast measurement of the end-to-end tests ignores text that a scrolling ancestor cuts off, such as the lower part of a long dialog on a small screen; what is not painted cannot be unreadable.

### The version moves to the settings page

The start page goes away. A section "About" at the end of the settings page shows the product name and the version reported by `GET /api/info`. The sign-in page keeps its version line, so a deployment can still be checked without an account.

## API

All under `/api`, all require a signed-in user, errors as `{code, message}`.

| Request | Who | Answer |
|---|---|---|
| `GET /boards` | anyone | `{boards: [Board], folders: [Folder]}` |
| `POST /boards` `{name, folderId?}` | anyone | `201` Board, the person is owner |
| `GET /boards/trash` | anyone | own deleted boards with `deletedAt`, `purgeAt` |
| `GET /boards/{id}` | member | BoardDetails: Board plus `lastOpenedAt`, `lastOpenedBy`, `members`, `inviteLinks` (owner only) |
| `PATCH /boards/{id}` `{name}` | editor | Board |
| `PUT /boards/{id}/folder` `{folderId}` | member | Board; `null` files it at the top level |
| `POST /boards/{id}/opened` | member | `204` |
| `DELETE /boards/{id}` | owner | `204`, into the trash |
| `POST /boards/{id}/restore` | owner | Board |
| `DELETE /boards/trash/{id}` | owner | `204`, for good |
| `POST /boards/{id}/members` `{email, role}` | owner | `201` Member |
| `PATCH /boards/{id}/members/{accountId}` `{role}` | owner | Member |
| `DELETE /boards/{id}/members/{accountId}` | owner, or the member themself | `204` |
| `POST /boards/{id}/invite-links` `{role}` | owner | InviteLink `{id, role, url, createdAt}` |
| `DELETE /boards/{id}/invite-links/{linkId}` | owner | `204` |
| `GET /invitations/{token}` | anyone | `{boardId, boardName, ownerName, role, currentRole}` |
| `POST /invitations/{token}/accept` | anyone | `{boardId, role}` |
| `POST /folders` `{name}` · `PATCH /folders/{id}` `{name}` · `DELETE /folders/{id}` | owner of the folder | Folder / `204` |

Board: `{id, name, role, owner: {id, name}, folderId, memberCount, createdAt, lastEditedAt, lastEditedBy: {id, name} | null, lastOpenedByMeAt}`. Names are trimmed and 1 to 100 characters (`invalid_name`). The owner's role cannot be changed and the owner cannot be removed (`409 owner_is_fixed`). Adding a person who is already a member answers `409 already_member`.

## Risks / Trade-offs

- **Readable invite tokens** in the database and its backups. → They open one board each, need an account, and can be revoked; the board's content is in the same backup.
- **Account lookup by email** when adding members. → Accepted, see above; an instance that minds can close registration and rely on invite links.
- **The overview is unpaged.** → One indexed query per request; paging can be added behind the same address when needed.
- **A deleted board disappears for its members without notice.** → It returns unchanged when the owner restores it. Notifications are out of scope.
- **Placeholder previews** make all tiles look alike. → The tile shows name, owner and last work as text; the preview arrives with content.

## Migration Plan

`V3__boards.sql` adds four tables and changes none. The start page is removed from the web app; its address, the application root, now shows the overview. Rolling back means deploying the previous images; the new tables are ignored by them.

## Open Questions

None that block the implementation. The assumptions in proposal.md await the owner's confirmation.
