## Decisions

- **SQL instead of loading all.** `AccountSearch` builds one `WHERE` from the filter (fixed SQL fragments per filter, nothing from the request in the SQL text) and the search, counts the matches, and selects the ids of one page in the chosen order; the rows are then built as before. The search uses `strpos(lower(…), :needle)`, so `%` and `_` are plain characters.
- **Order ties** go by `lower(name)`, `lower(email)`, then id, so pages never overlap.
- **Offset paging** (not cursors): the list is small enough per page and offsets give simple "Previous"/"Next" and a range. 50 per page; the server allows up to 100.
- **Unknown filter or order** answers 400 `invalid_search`; no parameters at all give the first 50 by name.
- **After an action** the current page is loaded again; when it ran empty (the last account of the last page was deleted) the list goes one page back.
- **Debounce** of 250 ms on typing, so that a search is one request, not one per letter.
