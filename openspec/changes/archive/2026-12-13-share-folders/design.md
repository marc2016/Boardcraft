## Context

Access to a board comes from one place: a row in `board_members` (`BoardAccess`). Folders (`folders`, with `parent_id` since #18) belong to one account, and each member files a board for themself through `board_members.folder_id`. Issue #175 wants a folder that several people see, so that sharing it shares its boards.

## Goals / Non-Goals

**Goals:** share a folder with people as editor or viewer; the boards its owner owns in it, at any depth, follow; the people see the folder and its boards; nothing outside `boards` needs to learn about folders.

**Non-Goals:** invite links for folders, emails on sharing, people other than the owner creating, filing or renaming in a shared folder, sharing a folder that somebody else shared with you.

## Decisions

### 1. Sharing a folder adds board members (not a view)

The issue names two readings: a shared folder adds members to its boards, or it is a view on boards that are shared anyway. A view would share nothing, and the issue says "so that sharing it shares the boards in it". So a folder share makes the people members of the boards. Alternative: check access through folders at request time. Rejected: `BoardAccess`, the live rooms (`BoardRooms`), member counts, history and previews all read `board_members`; materialised rows keep them right without change.

### 2. Rows marked with the folder, kept in step by one sync

`folder_members (folder_id, account_id, role, added_at)`, primary key `(folder_id, account_id)`, both foreign keys `ON DELETE CASCADE`, role `editor` or `viewer`.

`board_members.via_folder uuid REFERENCES folders (id) ON DELETE CASCADE`: null for a direct membership, else the shared folder that gave it. For such a row `folder_id` is the folder the board lies in (a folder of the owner), so the overview of the other person places it without new logic.

`FolderShares.sync(ownerId)` recomputes, for one folder owner, which rows should exist: for every share of a folder of the owner, every board whose owner row (`role = 'owner'`, `account_id = ownerId`) is filed in that folder or a folder inside it, for every person it is shared with who has no direct membership. Several shares that cover one board for one person (a folder and a folder inside it, both shared) give the highest role; the outermost share wins a tie. It compares that with the existing rows whose `via_folder` is a folder of the owner, inserts, updates role or `folder_id`, and deletes, and publishes `BoardChanged` for every board whose members changed, so open boards learn at once (a person who lost access is dropped by the room as today). It runs in the caller's transaction, after:

- folder created inside, moved, deleted (`Folders`),
- board created or duplicated into a folder, filed, restored from the trash (`Boards`, `BoardCopies`, templates and import where they take a folder),
- folder member added, changed, removed (`FolderShares`),
- board member removed or ownership transferred (`BoardMembers`), for the old owner as well.

A full recompute per owner is simple and cannot drift; an owner has tens of folders and boards, so it is cheap. Alternative: incremental updates per operation. Rejected as easy to get wrong (moves inside a shared tree, nested shares, deletes moving contents up).

Boards in the trash keep their rows; the trash hides them from everybody but the owner anyway, and restoring needs no special case.

### 3. Direct membership wins

The sync never touches a row whose `via_folder` is null, and does not create a row where one exists. `BoardMembers.add` of a person who has a row through a folder turns it into a direct one with the requested role (instead of answering "already a member"). Removing a member through a folder on the board is refused (`managed_by_folder`); so is leaving such a board. "Make owner" clears `via_folder` on the new owner's row; the sync for the old owner then drops rows that their folders gave.

### 4. Who sees which folders

`GET /api/boards` returns the person's own folders plus, for each folder shared with them, that folder and every folder inside it. A shared folder whose parent the person does not see gets `parentId: null`, so it lies at their top level. `FolderView` gains `owner` (null for one's own folders) and `sharedWith` (the number of people, for one's own folders; 0 for others'). Boards they reach through a folder carry `viaFolder` (the shared folder's id) in `BoardView`; their `folderId` is where the board lies inside the shared tree.

Folders of others are read-only: `Folders` already checks `account_id` for rename, move, delete, create inside and `Boards.file`, so those keep answering "not found". `Boards.file` is also refused for a board whose membership is `via_folder` (`managed_by_folder`), because its place follows the owner.

### 5. API

- `GET /api/folders/{id}/members`: owner of the folder and people it is shared with; the owner first, then by name; email addresses for the folder's owner only.
- `POST /api/folders/{id}/members` `{ email, role }`: owner only; `no_such_account`, `already_member`, and the owner cannot add themself.
- `PUT /api/folders/{id}/members/{accountId}` `{ role }`: owner only.
- `DELETE /api/folders/{id}/members/{accountId}`: the owner removes anybody; a person removes themself (leave).
- `GET /api/folders/{id}/candidates?query=`: suggestions like for boards (`BoardMembers.candidates`, its query moved to a shared helper).

Only top-level shares by the owner are offered in the UI for any of the owner's folders, nested ones included; a folder shared with you cannot be shared on by you.

### 6. Web app

- `FolderTile`: own folder menu gains "Share…"; a shared own folder shows a people icon and "Shared with n". A folder of somebody else shows "Shared by <name>" and its menu has only "Leave folder" (on the shared root; folders inside it have no menu).
- `ShareFolderDialog` modelled on the members part of `BoardSettingsDialog`, reusing `useMemberCandidates` with a folder source.
- `BoardMenu`: for a board with `viaFolder`, no "Move to folder" and no "Leave board".
- `BoardSettingsDialog`: a member through a folder shows "through folder <name>" in place of the role control and has no "Remove" (but keeps "Make owner").
- `OverviewPage`: inside a folder of somebody else, "New board" and "New folder" are hidden and its tiles take no dropped boards; tiles of boards through a folder cannot be dragged.
- Texts are plain English strings as today; the translation work (#15) moves them later.

## Risks / Trade-offs

- [A sync after every change costs a few queries] → per owner only, with indexes on `folder_members (account_id)` and `board_members (via_folder)`.
- [A person sees boards appear and vanish as the owner files them] → that is what sharing a folder means; the owner sees the share on the tile.
- [Boards in a shared folder owned by somebody else are not shared] → the folder's owner cannot add members to them today either; the tile of such a board still shows to those who are its members.

## Migration Plan

`V21__folder_sharing`: new table, new nullable column, indexes. Existing rows get `via_folder` null and stay direct. Rollback: an older server ignores the column and table; memberships through folders would then look direct, so roll back only before folders are shared.
