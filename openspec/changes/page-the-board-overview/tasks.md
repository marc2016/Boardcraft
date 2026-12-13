## 1. Server

- [ ] 1.1 `BoardAccess.page` and `folderCounts`; `GET /api/boards` with `view` answers a page, `GET /api/folders` the folders with counts
- [ ] 1.2 Tests for the views, the search, paging and the counts

## 2. Web app

- [ ] 2.1 `fetchBoardPage`, `fetchFolders`; `BoardsProvider` loads folders; `OverviewPage` loads the boards a page at a time with "Show more boards", debounce, reload of what is shown
- [ ] 2.2 Folder tiles count from the server
- [ ] 2.3 Texts in all eight languages
- [ ] 2.4 Unit and e2e tests, the mocked server answers pages and folders
