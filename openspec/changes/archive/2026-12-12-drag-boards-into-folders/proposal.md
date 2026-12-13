# Proposal

Issue: #60

## Why

A board gets into a folder only through its menu entry "Move to folder" and a dialog. Sorting many boards that way takes three clicks each. Dragging a tile onto a folder is what people expect from every file manager.

## What Changes

- **Drag a board onto a folder.** In the overview, a board tile can be dragged with the mouse onto a folder tile; the board is filed there. The folder tile shows while a board is over it that it takes it.
- **Drag it out again.** In a folder, dragging a board onto "All boards" (the path above the title or the entry in the sidebar) moves it back to the top level.
- **The menu entry stays** as the way for the keyboard, screen readers and touch, where dragging between tiles is not offered.
- Screen readers hear where the board went.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `boards`: new requirement "Dragging boards into folders" next to "Folders".

## Impact

- Web app only: `boards/boardDrag.ts` (new), `BoardTile.tsx`, `FolderTile.tsx`, `OverviewPage.tsx`, `shell/Sidebar.tsx`, `BoardsProvider.tsx`. The server's `PUT /api/boards/{id}/folder` is used as by the dialog.
