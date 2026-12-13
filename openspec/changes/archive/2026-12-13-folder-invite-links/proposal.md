## Why

Issue: #192

A board can be shared with an invite link, a folder only by adding people one by one.
Owners of a shared folder want to hand out one link, as they do for a board.

## What Changes

- The owner of a folder can create an invite link per role (editor, viewer) in the
  folder's Share dialog, copy it and revoke it, like the invite links of a board.
- Whoever opens a folder link signs in, sees the folder, its owner and the role, and
  joins: the folder is shared with them in that role, with every board the owner owns
  in it. A role they already have is never lowered.
- Folder links use the same `/join/<token>` address and invitation endpoints as board
  links; the invitation says which kind it is.

## Capabilities

### New Capabilities

### Modified Capabilities

- `folder-sharing`: invite links for shared folders.

## Impact

- Migration `V24__folder_invite_links` (table like `board_invite_links`).
- `GET/POST/DELETE /api/folders/{id}/invite-links[/{linkId}]` for the owner.
- `GET /api/invitations/{token}` gains `kind` (`board` or `folder`), `folderId` and
  `folderName`; accepting answers `folderId` for a folder link.
- Share dialog of a folder and join page; texts in all eight languages.
