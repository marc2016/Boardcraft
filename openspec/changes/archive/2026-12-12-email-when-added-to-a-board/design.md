## Decisions

- **Sent after commit** through a `@TransactionalEventListener`, so a failed addition
  sends nothing. The `Mailer` sends in the background, so adding stays fast.
- **Only confirmed and enabled accounts** get it: an unconfirmed address may not be the
  person's, and a disabled account cannot open the board.
- **Plain text**, like the other messages: owner's name, board name, role and the link
  `<base-url>/b/<board id>`. The subject is kept to one line whatever the board name holds.
- **Not sent** for invite links, role changes and transfers; each could be added later
  if people ask. No per-person opt-out yet: there is one message per addition, which is
  rare.
