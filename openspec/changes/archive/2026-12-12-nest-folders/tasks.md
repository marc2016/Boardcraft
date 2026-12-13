## 1. Server

- [x] 1.1 Migration `V18__nested_folders`
- [x] 1.2 `Folders`: create inside, move with cycle and depth checks, delete one level up
- [x] 1.3 `PUT /api/folders/{id}/parent`, `parentId` in folder views and on create
- [x] 1.4 Test in `BoardTests`

## 2. Web app

- [x] 2.1 `folders.ts` (path, folders in a folder, folders inside) with tests
- [x] 2.2 Overview: subfolders, "New folder" in folders, path with drop targets, delete text
- [x] 2.3 Folder menu "Move to folder" with `MoveDialog` for boards and folders
- [x] 2.4 e2e: create inside, drag a board in, path, move, delete
