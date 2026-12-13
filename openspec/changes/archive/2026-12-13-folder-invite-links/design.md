## Context

Board invite links live in `board_invite_links` (one per board and role, a random
token) and are accepted at `/join/<token>`. Folders are shared through
`folder_members`, and `FolderShares.sync` turns that into board memberships.

## Decisions

- **Own table, same shape.** `folder_invite_links` with one link per folder and role;
  creating a link for a role that has one returns the existing link. Revoking deletes
  it; people who joined stay.
- **One join address.** The invitation endpoints look the token up among folder links
  first, then board links, and answer `kind`. The join page shows "invites you to the
  folder" and opens the folder after joining.
- **Joining is sharing.** Accepting adds the person to `folder_members` in the link's
  role (or raises a lower one) and runs `sync` for the owner, so the boards follow as
  with sharing by hand. The owner opening their own link stays owner.
- **No email** is sent on joining by link; the person joined on their own.

## Risks / Trade-offs

- A link is as good as a password for the folder's boards; it can be revoked at any
  time, as for boards.
