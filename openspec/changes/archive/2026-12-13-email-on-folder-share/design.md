## Decisions

- **Same path as board emails.** `MemberMails` already sends the board email after the commit, only with email delivery, only to confirmed and enabled accounts. A second event `FolderShared` goes through the same checks; the shared parts became `recipient` and `ownerName`.
- **One email per folder.** The board memberships that `FolderShares.sync` adds through the folder publish no `MemberAdded`, so the person gets one message, not one per board.
- **Link to the folder** (`/folders/<id>`), which the person can open read-only.
- **Role words** reuse `member.editor` / `member.viewer`.
