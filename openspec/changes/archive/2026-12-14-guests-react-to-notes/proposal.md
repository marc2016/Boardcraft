# Let guests react to sticky notes

Issue: #308

## Why

Guests who join a board through a guest link (#13) see the reactions on sticky notes
but cannot give one: reactions were stored per account, and guests have none. In a
workshop the people who came by link are often the ones who should vote. Marc wants
guests to react like members do, on links to view as well as on links to edit, just
as members with read access may react (#42).

## What Changes

- A guest can give and take back reactions to sticky notes, with the quick emoji and
  with any emoji of the set, on a link to view and on a link to edit.
- A guest's reaction is stored with the guest and keeps the guest's name, so that it
  stays readable after the guest is removed or the link ends.
- The reactions a board sends name each person by account, or, for a guest, by the
  guest's id, so that the guest's browser marks its own reactions.
- Everything else guests may not do stays as it is: comments, parking, note inboxes,
  live reactions, uploads and the rest.

## Capabilities

### New Capabilities

### Modified Capabilities

- `note-reactions`: guests react, too.
- `guest-access`: reactions leave the list of what guests may never do.

## Impact

- Database: migration `V31__guest_reactions.sql` lets a reaction belong to a guest.
- Backend: `ElementReactions`, `BoardRooms` (guest messages, `react`, reactors on the wire).
- Frontend: the selection bar offers "React" to guests; reactors of guests are read
  like people (`guest:<id>`).
- No new texts, so no translations.
