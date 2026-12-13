# Page the board overview

Issue: #26

## Why

The overview loads every board of the person at once and filters them in the browser. That is fine for a few dozen boards and slow for accounts with thousands. The account list in the administration was paged on the server in #183; the overview should work the same way.

## What Changes

- `GET /api/boards?view=all|folder|recent|shared&folder=<id>&query=<text>&offset=<n>&limit=<n>` answers one page of the boards a view shows, searched on the server: `{boards, total}`. 48 by default, at most 200. "Recent" stays at 12 at most.
- `GET /api/folders` answers the folders the overview shows, each with how many boards the person filed in it, and how many boards the person has at all: `{folders, boards}`.
- `GET /api/boards` without `view` stays as it is, for scripts and older web apps.
- The overview loads the folders once and the boards of the open view a page at a time: 48 tiles, then a button "Show more boards" with "48 of 130 boards" below the tiles. A search, a new view or another folder starts at the first page again; typing waits 250 ms before it asks. After an action the boards already shown are loaded again.
- Folder tiles take the number of boards from the server.

## Capabilities

### New Capabilities

### Modified Capabilities

- `boards`: the overview shows boards a page at a time, and the search runs on the server.

## Impact

Server: `BoardAccess` (page and counts), `BoardController`, `FolderController`, `BoardViews`. Web app: `fetchBoardPage`, `fetchFolders`, `BoardsProvider`, `OverviewPage`, `FolderTile`, texts in eight languages, unit tests and the mocked server of the e2e tests.
