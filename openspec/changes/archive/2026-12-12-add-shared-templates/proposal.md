# Proposal

Issue: #61

## Why

Every board starts empty. Teams that run the same kind of session again and again (a retrospective, a sprint planning, a user story map) rebuild the same layout each time, and a good layout that one person made stays hidden on their own board. Boardcraft should let a person copy a board, and let everyone on an instance share layouts as templates and find the good ones through ratings. This change also takes over the scope of #9 (duplicate a board, start a board from a template), which was closed as a duplicate of #61.

## What Changes

- **Duplicating a board**: the board menu gets an entry "Duplicate" for the owner and editors. It creates a new board owned by the person who duplicated it, named "Copy of <name>", with the same elements and background, filed in the same folder as the original is for that person. Members, invite links, reactions and the trash state are not copied.
- **Publishing a template**: the owner of a board can publish it as a template, with a name and an optional description. Publishing takes a snapshot: later work on the board does not change the template, and the template stays when the board is deleted. The author can update the template from the board (a new snapshot that keeps the ratings), change its name and description, or remove it.
- **Templates page**: a new sidebar entry "Templates" shows every template of the instance as a tile with its picture, name, author, description, average rating and number of ratings. Templates can be sorted by rating or by newest and narrowed with a search field. A larger picture can be opened before using a template.
- **Starting from a template**: "Use template" creates a new board for the person, named after the template (changeable before it is created), with the template's elements and background. The person becomes its owner and only member. The "New board" dialog of the overview links to the templates page.
- **Ratings**: every signed-in user except the author can rate a template with one to five stars, change the rating and take it back. One rating per person and template.
- **Moderation**: administrators can remove any template.
- **Images**: when images on boards (#6) are part of the code, duplicating, publishing and using a template copy the image files, so that each board keeps its own files and the cleanup of one board never removes images another board shows.

## Capabilities

### New Capabilities

- `board-templates`: publishing a snapshot of a board as a template visible to all users of the instance, the templates page, starting a board from a template, rating templates, and removing templates by their author or an administrator.

### Modified Capabilities

- `boards`: a new requirement for duplicating a board, and the board menu gains "Duplicate" and, for the owner, "Publish as template" or "Update template".
- `app-shell`: the sidebar lists the new entry "Templates".

## Impact

- **Backend**: Flyway migration with a column `kind` on `boards` (`board` or `template`), and tables `templates` and `template_ratings`; a service that copies a board's elements and preview into a new board, used by duplicating, publishing, updating and using a template; new endpoints `POST /api/boards/{id}/duplicate`, `GET/POST /api/templates`, `PATCH/DELETE /api/templates/{id}`, `PUT /api/templates/{id}/snapshot`, `POST /api/templates/{id}/boards`, `PUT/DELETE /api/templates/{id}/rating` and `GET /api/templates/{id}/preview`. The board overview, trash, preview, socket and purge only ever see boards of kind `board`.
- **Frontend**: new route `/templates` with its page, tiles, star rating and dialogs; sidebar entry; board menu entries and their dialogs; link in the "New board" dialog; API functions in `lib/api.ts`.
- **Tests**: backend integration tests for duplicating, templates, ratings and access; frontend unit tests for the new page and dialogs; an end-to-end test that publishes a template and starts a board from it.
- **Coordination**: #6 (images) is being built in parallel. Whichever change lands second adds the copying of image files to the copy service.
