## Context

`board_members` holds one row per person and board with the role `owner`, `editor` or `viewer`. A partial unique index (`board_members_owner_key`) allows one owner per board. Every permission check already asks "is the role at least owner", so it does not care how many owners there are. The places that assume exactly one owner are:

- `BoardAccess.SELECT` joins the owner row to name the owner, which would repeat a board once per owner.
- `BoardMembers.transfer` demotes the caller; `changeRole` and `remove` refuse any owner.
- `Boards.fileForOwner` looks the owner up with `single()`.
- `AccountRemoval` hands a board to an heir or deletes it.
- `FolderShares.sync(ownerId)` runs for one owner.

## Goals / Non-Goals

**Goals:** several equal owners; a board never without an owner; nothing else about members, links, guests or folders changes.

**Non-Goals:** a separate "co-owner" role with fewer rights; adding somebody as owner straight from the add form or by invite link; an email when someone becomes owner.

## Decisions

1. **Equal owners, one role.** More rows with role `owner`, no new role. Every check that asks for the owner keeps working, and the web app's `role === 'owner'` checks stay right. A weaker co-owner role was considered; it would have doubled every rule ("may a co-owner delete? share links?") for little gain.
2. **At least one owner.** Changing an owner's role and removing an owner (also leaving) is refused with `last_owner` when no other owner would remain. Checked inside the transaction after locking the board's owner rows (`SELECT … FOR UPDATE`), so two owners removing each other at once cannot leave none.
3. **"Make owner" adds.** `PUT /api/boards/{id}/owner` keeps its path and body and now only promotes the member. Handing a board over is "make owner, then leave".
4. **Promotion from a folder.** A member through a shared folder who is made owner becomes a direct member, as before (`setRole` clears `via_folder`).
5. **Which owner the API names.** `owner` on a board is the caller when they are an owner, otherwise the owner with the earliest `added_at`. Folder drag rules in the overview compare `board.owner.id` with the folder's owner; for an owner that is themself, as before.
6. **Folders.** Each owner files the board in their own folders; `FolderShares.sync` runs per owner and already only touches rows that came through that owner's folders. After a member is removed, the board's every owner is synced, so that a person a folder of any owner still gives the board to gets it back. Filing a board through an editor's shared folder uses the owner of that folder, who must be an owner of the board.
7. **Deleting an account.** A board with another owner keeps its other owners: the account's row is just removed, whichever choice the administrator made. Only boards the account owns alone get an heir or are deleted.
8. **Trash.** Unchanged code: `deleted_at` is on the board, and the trash lists boards where the person's role is owner, so every owner sees it.

## Risks / Trade-offs

- An owner can remove another owner. That is the point of equal owners; the question before "Make owner" says so.
- API clients that relied on the caller becoming an editor after `PUT …/owner` now stay owner. The only client is the web app.
