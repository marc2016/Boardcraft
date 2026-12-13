## 1. Server

- [ ] 1.1 Migration `V21__folder_sharing`: table `folder_members`, column `board_members.via_folder`, indexes
- [ ] 1.2 `FolderShares`: members of a folder (list, add, change, remove, leave), candidates, `sync(ownerId)` with `BoardChanged` for changed boards
- [ ] 1.3 Call the sync from `Folders` (create inside, move, delete), `Boards` (create, file, restore, copies), `BoardMembers` (remove, transfer) and templates/import where they take a folder
- [ ] 1.4 `BoardMembers.add` turns a membership through a folder into a direct one; remove, leave and filing refused with `managed_by_folder`
- [ ] 1.5 Overview returns shared folders (owner, `sharedWith`, parent null at the root of a share); `viaFolder` in board and member views
- [ ] 1.6 Endpoints under `/api/folders/{id}/members` and `/api/folders/{id}/candidates`
- [ ] 1.7 Tests: share, nested shares and highest role, filing in and out, delete and move of folders, direct membership wins, add turns direct, leave, transfer, refusals; `./mvnw verify` passes

## 2. Web app

- [ ] 2.1 `api.ts` types and calls; mock server learns folder members and shared folders
- [ ] 2.2 `ShareFolderDialog` with suggestions; "Share…" in the folder menu; shared marker on own tiles
- [ ] 2.3 Folders of others: "Shared by", only "Leave folder" on the root, no create or drop inside, no drag of their boards
- [ ] 2.4 `BoardMenu` and `BoardSettingsDialog` for members through a folder
- [ ] 2.5 Unit tests and e2e: share a folder, the other person sees it read only, leave, board settings mark

## 3. Wrap up

- [ ] 3.1 `openspec validate share-folders --strict`, `scripts/check-openspec-issues.sh`, lint, type check, tests
