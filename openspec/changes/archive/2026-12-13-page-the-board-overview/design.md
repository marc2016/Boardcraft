## Decisions

- **Same pattern as the account list (#183).** SQL with a fixed `WHERE` fragment per view, the search as `strpos(lower(b.name), :needle) > 0` (so `%` and `_` are plain characters), a count of the matches and one page with `LIMIT`/`OFFSET`. Ties in the order go by id, so pages never overlap.
- **Views on the server.** "All boards" shows the boards at the top level, but while searching it looks into every folder; a folder shows the boards filed in it; "Shared with me" the boards with a role other than owner; "Recent" the boards the person opened, latest first, at most 12 (no further page). Boards in the trash never count.
- **Unknown view** answers 400 `invalid_view`; a folder view without a folder answers 400 as well. A folder id the person has no folder for simply finds no boards: the web app already says "folder not found" from the folder list.
- **Folders apart from boards.** The folder list is small and is needed by every view (tiles, path, which folders take boards), so it is loaded once by `BoardsProvider` from `GET /api/folders`, together with the number of boards per folder and in all. The empty state "no boards yet" uses that number.
- **Old answer kept.** `GET /api/boards` without `view` still returns `{boards, folders}`; the many server tests and possible scripts keep working. `GET /api/boards` with `view` is a second mapping (`params = "view"`).
- **"Show more" instead of pages.** Tiles grow downwards, so the next page is appended under a button rather than replacing the tiles with "Previous"/"Next". 48 per page fills rows of 2, 3, 4 and 6 tiles.
- **Reload keeps what is shown.** After an action (rename, move, duplicate, delete, a drop on a folder, a new preview) the folders and as many boards as were shown are asked for again, in pages of at most 200, and replace the old ones; nothing jumps back to the first page.
- **Debounce** of 250 ms on typing.
