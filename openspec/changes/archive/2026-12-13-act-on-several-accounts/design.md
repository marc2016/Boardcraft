## Decisions

- **No new endpoint.** The web app calls the existing endpoints for each selected account, one after the other. They already check everything (own account, last administrator) and write the admin log, one entry per account, as the issue asks. A failure of one does not stop the others; the list is reloaded and an alert names what failed.
- **Selection per page.** Only accounts on the shown page can be selected, and the selection is cleared on any change of page, search, filter or order, so that nothing that is not on the screen is acted on.
- **One choice for owned boards** when deleting several: take over or delete, applied to every selected account that owns boards. Accounts without boards are deleted without the parameter.
- **Not the own account**: it has no checkbox, as it has no menu today.
