## Why

Issue: #17

When an owner adds someone to a board, the person only finds out the next time they
open Boardcraft. A short email tells them at once and links to the board.

## What Changes

- When the owner adds a member directly (by email address), the server sends that
  person an email naming the owner, the board and the role, with a link to the board.
- Only if email delivery is configured, and only to confirmed, enabled accounts.
- No email for joining through an invite link (the person did it themselves), for
  role changes or for transfers of ownership.

## Capabilities

### New Capabilities

### Modified Capabilities

- `board-sharing`: an email to people added to a board.

## Impact

- Backend: new `MemberMails` listener, `BoardMembers.add` publishes `MemberAdded`,
  `Mailer.send` becomes public.
- No migration, no frontend change.
