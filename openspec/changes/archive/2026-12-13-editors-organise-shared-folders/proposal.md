## Why

Issue: #194

Only the owner of a shared folder can put boards and folders into it or arrange
them. People the folder is shared with as editors want to organise it as well.

## What Changes

- Editors of a shared folder can create boards and folders in it, at any depth.
  What they create belongs to the owner of the folder, like everything in it, and
  everybody the folder is shared with sees it.
- Editors can rename and move the folders inside the shared folder, and move its
  boards between the owner's folders they may organise, by the board menu or by
  dragging. Nothing moves out to the owner's top level.
- The shared folder itself stays the owner's: only the owner renames, moves,
  shares or deletes it, and only the owner deletes boards and folders.
- The overview tells the web app how a folder is shared with the person (`role`).

## Capabilities

### New Capabilities

### Modified Capabilities

- `folder-sharing`: editors organise what lies in a shared folder.

## Impact

- `FolderShares.organiser`, `Folders.create/rename/move`, `Boards.create/file`.
- `GET /api/boards` folders of others carry `role`.
- Overview, folder tile and board menus, move dialog, dragging boards; one new text
  in all eight languages. No migration.
