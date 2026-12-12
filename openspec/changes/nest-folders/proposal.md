# Folders inside folders

Issue: #18

## Why

A flat list of folders is not enough once someone has many boards: "Clients" wants a folder per client, and each client a folder for offers. Issue #18 asks for shared folders and folders inside folders; this change does the second. Shared folders need their own decision about membership and are split off as a new issue.

## What Changes

- A folder can lie inside another folder of the same person, up to eight levels deep.
- "New folder" works inside an open folder; a folder shows the folders inside it before its boards, and its tile counts both.
- The path above a folder lists every folder it lies in; each entry is a link and a place to drop boards.
- Folders get "Move to folder" in their menu, which leaves out the folder itself and those inside it.
- Deleting a folder moves the boards and folders in it one level up, not to the top level.

## Capabilities

### New Capabilities

### Modified Capabilities

- `boards`: folders can lie in folders; deleting moves what is inside one level up.

## Impact

Server: migration `V18__nested_folders` (`folders.parent_id`), `Folders` (create inside, move, delete one level up, depth and cycle checks), `PUT /api/folders/{id}/parent`, `parentId` in folder views. Web app: `folders.ts`, `OverviewPage`, `FolderTile`, `MoveDialog`.
