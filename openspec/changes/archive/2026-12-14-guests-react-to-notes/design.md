## Context

`element_reactions` has one row per board, element, emoji and account; its primary key
contains `account_id`, which references `accounts`. Guests (#13) are no accounts: they
are rows in `board_guests`, and a connection of a guest has `guestId` and no
`accountId`. The chat (#241) already stores what guests write, with `guest_id` and a
copied `guest_name`.

## Decisions

- **A reaction belongs to an account or to a guest.** `account_id` becomes nullable and
  a reaction gets `guest_id` and `guest_name`; exactly one of the two ids is set. The
  primary key becomes a unique index on board, element, emoji and
  `coalesce(account_id, guest_id)`, so a person still gives each emoji once, and
  `ON CONFLICT DO NOTHING` keeps working.
- **`guest_id` has no foreign key.** Removing a guest or ending the link keeps their
  reactions with their name, the way a removed member's reaction keeps theirs. With a
  foreign key set to null the guest would no longer be told apart from others, and
  the unique index would break; the rows still go with the note and the board.
- **On the wire** a reactor is `{accountId, name}` for a member, and
  `{accountId: null, guestId, name, guest: true}` for a guest, as people already are.
  The browser turns a guest into `accountId: "guest:<guestId>"`, the id it already uses
  for the guest in `me` and in the people list, so "You" and the own-reaction mark work
  unchanged.
- **Scope.** Only note reactions open up. Live reactions, comments, parking and the
  rest stay refused for guests.

## Risks

- Names of people who reacted were already sent to guests; nothing new is revealed.
