## Decisions

- **Search, filter and order in the browser.** The server already sends every account; a few thousand rows are fine to filter locally, and it keeps the API unchanged. Paging on the server is its own issue (#183) for very large instances.
- **Sessions are Spring Session rows** whose principal is the account id and whose expiry lies ahead. The count is read once per list.
- **Sign out everywhere** deletes those rows and publishes `SessionsEnded`, as changing the password already does, so open boards close too. It is refused for the own account (`own_account`), like the other actions; the own sessions are ended from the settings. It is offered only while the account has sessions.
- **One `<select>` for the filter and one for the order** rather than sortable column headers, so that the cards on phones get the same controls.
