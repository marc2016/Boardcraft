## Context

Boards in a shared folder are those the folder owner owns and filed there;
`FolderShares.sync` gives the people the folder is shared with memberships
through it. Filing is per person (`board_members.folder_id`).

## Decisions

- **The owner owns what editors create.** A board or folder an editor creates in a
  shared folder is owned by the folder's owner, so that sync shares it like the rest
  and it stays when the editor leaves. The editor reaches it through the folder; the
  board's "last edited by" names the editor.
- **One check.** `FolderShares.organiser(folder, person)` answers the folder's owner
  when the person owns it or is an editor of it or of a folder around it; viewers
  get 403, people who do not see it 404.
- **Inside only.** Renaming and moving apply to folders inside the shared folder,
  never to the folder that was shared itself; a target must be a folder of the same
  owner that the person may organise. Boards move the same way, changing where the
  owner filed them, so they move for everybody.
- **Own boards stay own.** Filing one of the editor's own boards into the shared
  folder would hand it to the folder's owner; that is left out.
- **Dragging** marks a dragged board that comes with a shared folder with an extra
  drag type naming the owner, so that only that owner's folders take it.

## Risks / Trade-offs

- An editor can create boards that count as the owner's. Owners can delete them.
