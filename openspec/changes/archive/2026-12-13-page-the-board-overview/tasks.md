## 1. Server

- [x] 1.1 `BoardAccess.page` and `folderCounts`; `GET /api/boards` with `view` answers a page, `GET /api/folders` the folders with counts
- [x] 1.2 Tests for the views, the search, paging and the counts

## 2. Web app

- [x] 2.1 `fetchBoardPage`, `fetchFolders`; `BoardsProvider` loads folders; `OverviewPage` loads the boards a page at a time with "Show more boards", debounce, reload of what is shown
- [x] 2.2 Folder tiles count from the server
- [x] 2.3 Texts in all eight languages
- [x] 2.4 Unit tests for paging, reload and server search; the mocked servers of unit and e2e tests answer pages and folders from one helper
