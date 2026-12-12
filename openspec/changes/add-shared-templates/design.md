# Design

## Context

Boards live in `boards`; access comes only from `board_members` (see `BoardAccess`). The content is in `board_elements` (one row per element, deleted ones kept as tombstones), the tile picture in `board_previews`, reactions in `element_reactions`. Everything that lists or opens boards (overview, views, trash, preview, socket, purge) starts from `board_members` or filters by `deleted_at`. Images on boards (#6) are being built in parallel; their design keeps files per board (`board_images`, object key `boards/<boardId>/images/<imageId>`) and removes files no element of the board refers to.

## Goals / Non-Goals

**Goals:**
- One copy routine for duplicating, publishing, updating and using a template.
- Templates readable by every signed-in user without making them boards anybody is a member of.
- No change to how existing boards are listed or opened.

**Non-Goals:**
- Opening a template as a read-only board (a larger picture is enough for choosing).
- Categories, tags, comments on templates, or templates shared only with some users.
- Built-in templates shipped with Boardcraft (could be a follow-up issue).
- Copying a board between instances (export and import, #63).

## Decisions

### A template is a hidden board plus a row in `templates`

Migration `V7__templates.sql` (renumbered if #6's `V7__board_images.sql` lands first):

```
ALTER TABLE boards ADD COLUMN kind text NOT NULL DEFAULT 'board' CHECK (kind IN ('board', 'template'));

templates (id uuid PK,
           board_id uuid NOT NULL UNIQUE REFERENCES boards ON DELETE CASCADE,   -- the snapshot
           source_board_id uuid UNIQUE REFERENCES boards ON DELETE SET NULL,
           author_id uuid REFERENCES accounts ON DELETE SET NULL,
           name text NOT NULL, description text NOT NULL DEFAULT '',
           published_at timestamptz NOT NULL, updated_at timestamptz NOT NULL)

template_ratings (template_id uuid REFERENCES templates ON DELETE CASCADE,
                  account_id uuid REFERENCES accounts ON DELETE CASCADE,
                  stars smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
                  rated_at timestamptz NOT NULL,
                  PRIMARY KEY (template_id, account_id))
```

The snapshot is stored as a board of kind `template` that has no members. It reuses `board_elements` and `board_previews` as they are, so the copy routine and the picture code work for both, and the snapshot is unreachable through every existing path because nobody is a member. Removing a template deletes its snapshot board, and the cascades clean up elements, preview and ratings.

*Alternative*: a flag on the source board, copied live when used. Rejected: the template would change while people work on the board, would vanish with it, and the board's content would be readable by everyone. *Alternative*: a JSON blob of elements in `templates`. Rejected: a second format for the same content, and the preview and image code would need a second path.

`source_board_id` is `UNIQUE` so a board is the source of at most one template, and `SET NULL` so deleting the board for good keeps the template.

### One copy routine

`BoardCopies.copy(fromBoardId, toBoardId, accountId)` copies, in one transaction: background, every element that is not a tombstone (same element ids, `version` reset to 1, `updated_by` the copying person), and the preview row. Reactions, members, invite links and tombstones are not copied. Element ids can stay the same because the key of `board_elements` is `(board_id, id)`.

- Duplicate: `Boards.create` for the new name and folder, then copy.
- Publish: create a board of kind `template`, copy, insert `templates`.
- Update: delete the snapshot's elements and preview, copy again; ratings stay.
- Use: create a board for the user, copy from the snapshot.

Board purge must skip boards of kind `template`; they are never in the trash, so it already does, but a test pins it.

### Images (#6)

With images, a copy must also copy the `board_images` rows and objects to the new board, under new image ids, and rewrite the `image` reference in the copied elements. Sharing files across boards was rejected: #6's cleanup decides per board, and a shared file would be removed when the first board stops using it. Whichever of #6 and this change is merged second adds this step to `BoardCopies` and a test for it. Copying uses the storage's server-side copy where S3 offers it.

### Access

- Duplicate: `access.require(id, me, EDITOR)`.
- Publish and update: `require(sourceId, me, OWNER)`; update additionally checks `author_id = me`.
- Change details: author only. Remove: author or administrator.
- List, picture, use, rate: any signed-in user; rating refused for the author.
- `GET /api/templates/{id}/preview` serves the snapshot's preview row; it is not reachable through `/api/boards/{id}/preview`, which requires membership.

### API

| Method and path | Body | Answer |
| --- | --- | --- |
| `POST /api/boards/{id}/duplicate` | – | 201, board |
| `GET /api/templates` | – | list with id, name, description, author (id, name, or null), published and updated time, preview version, average, count, own rating, `mine`, `sourceBoardId` for the author |
| `POST /api/templates` | `boardId`, `name`, `description` | 201, template; 409 `template_exists` with the existing id |
| `PATCH /api/templates/{id}` | `name`, `description` | template |
| `PUT /api/templates/{id}/snapshot` | – | template |
| `DELETE /api/templates/{id}` | – | 204 |
| `POST /api/templates/{id}/boards` | `name` | 201, board; 404 when removed |
| `PUT /api/templates/{id}/rating` | `stars` | template |
| `DELETE /api/templates/{id}/rating` | – | template |
| `GET /api/templates/{id}/preview` | – | PNG |

The board answer of the overview gains `templateId` (only for the owner), so the board menu knows whether to show "Publish as template" or "Update template".

The list is returned whole and ordered and searched in the browser, like the overview. With hundreds of templates that is still small; paging can come later without changing the specs.

### Web app

- Route `/templates` with `TemplatesPage`: header with order switch and search field, grid of `TemplateTile` (picture, name, author, description, `StarRating`, menu). The tile's picture opens `TemplateDialog` with the larger picture and "Use template".
- `StarRating` is a radio group of five stars (arrow keys change, value announced), with a "Remove rating" button when the user has rated; read-only for the author.
- "Use template" opens a small dialog with the name field filled in, then navigates to `/b/<id>`.
- Board menu: "Duplicate" (creates and shows the copy in the overview), "Publish as template" / "Update template" (dialog with name and description, or confirmation for update).
- Sidebar entry "Templates" after "Trash", icon `mdiViewGridPlusOutline`.
- The "New board" dialog gets a link "Start from a template".

## Risks / Trade-offs

- [Large boards make copying slow] → One `INSERT … SELECT` per table inside the database; no element passes through Java.
- [Templates with unwanted content are visible to everyone] → Administrators can remove any template; publishing is limited to owners.
- [`kind` column forgotten in a future query] → The snapshot has no members, so member-based queries never see it; the purge test pins the trash path.
- [Two migrations numbered V7 in parallel branches] → Renumber at merge; the migration test catches a clash.

## Migration Plan

One forward Flyway migration with defaults; existing boards become kind `board`. Rollback means dropping the two tables and the column; no existing data changes.
