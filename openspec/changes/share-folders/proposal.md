# Shared folders

Issue: #175

## Why

Folders are personal today: a team that works on ten boards for one client has to add every person to every board, one by one, and again for each new board. Issue #175, split off from #18, asks for a folder that several people see, so that sharing the folder shares the boards in it.

The open question in the issue is how folder sharing relates to board membership. This change answers it: **sharing a folder makes the people members of the boards in it**. Membership stays the only source of access, so every check that exists today (the board page, live editing, previews, images, history) keeps working without knowing about folders. The memberships that a folder gives are marked with the folder, kept in step with what the folder holds, and end when the board leaves the folder or the person leaves the folder.

## What Changes

- **Share a folder.** The owner of a folder gets "Share…" in the folder's menu. The dialog adds people by email address (with the same suggestions as for boards) as editor or viewer, changes their role and removes them.
- **Boards in it follow.** Every board the folder's owner owns that lies in the folder, or in a folder inside it, gets the folder's people as members with their folder role. A board moved or created into the folder gets them too; a board moved out loses them. Boards in the folder that its owner does not own are not shared by it.
- **Direct membership wins.** Somebody who is already a member of a board keeps that membership and role; a folder never changes it. Adding a person to a board directly who is a member through a folder turns them into a direct member.
- **What the others see.** People a folder is shared with see it, with the folders inside it, at the top level of "All boards", marked with its owner's name. Its boards are inside it. They cannot rename, move, delete or file into it, and they cannot refile its boards; they can leave the folder, which takes them off its boards.
- **Board settings.** Members through a folder are listed with the folder's name. Their role and removal are changed on the folder, not on the board. "Make owner" still works and turns them into the owner.
- **The owner's folder tile** shows that the folder is shared and with how many people.

Not in this change (new issues): invite links for folders, an email when a folder is shared with somebody, people other than the owner organising a shared folder.

## Capabilities

### New Capabilities

- `folder-sharing`: sharing a folder with people, how its boards follow, what the people it is shared with see and may do.

### Modified Capabilities

- `boards`: folders are no longer only seen by their maker; menus of boards and folders that came through a shared folder.
- `board-sharing`: members through a folder in the board settings, adding such a person directly.

## Impact

Server: migration `V20__folder_sharing` (table `folder_members`, column `board_members.via_folder`), a service `FolderShares` that keeps the memberships in step (called after every change of folders, filing, board ownership and folder members), folder member endpoints under `/api/folders/{id}/members`, folders shared with a person in `GET /api/boards`, `viaFolder` in board and member views. Web app: `FolderTile`, a share dialog, `BoardMenu`, `BoardSettingsDialog`, `OverviewPage`, `api.ts`, mock server and e2e tests.
