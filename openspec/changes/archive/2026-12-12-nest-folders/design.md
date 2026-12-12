## Decisions

- **`parent_id` on `folders`**, null at the top level, with `ON DELETE SET NULL` as a safety net; the application moves what is inside a deleted folder one level up before deleting it, in one transaction.
- **Checks on the server.** The parent must be the person's own folder (404 otherwise, as for boards). A folder cannot move into itself or a folder inside it (`folder_into_itself`). At most eight levels (`folders_too_deep`), counted with what the moved folder holds.
- **Deleting moves up one level**, boards and folders alike. Before, boards went to the top level; with nesting, one level up keeps the order the person made.
- **Moving folders by menu only.** Boards can be dragged onto folders and onto the path; dragging folders is left out for now.
- **Search** in "All boards" still searches all boards; folder views search the boards in that folder.
- **Shared folders** are a new issue (#175): they need a decision on how folder sharing relates to board membership.
