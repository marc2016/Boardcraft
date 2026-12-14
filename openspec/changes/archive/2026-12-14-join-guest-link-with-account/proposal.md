## Why

Issue: #307

A signed-in person who opens a guest link joins as a guest today, under a name they type, and the board does not reach their overview. Marc wants a choice there: join with the account, or as a guest.

## What Changes

- Opening a guest link while signed in shows a choice first: "Join with my account" or "Join as a guest".
- Joining with the account makes the person a member with the role of the link, as an invite link does: a role they already have is never lowered. It works only while the link works (admin switch on, not run out, not revoked, board not in the trash).
- The membership stays when the link ends; the owner removes it in the list of members, as for any member (Marc's choice on a card, Dec 14).
- "Join as a guest" leads to the name field as before. People without an account see no choice.

## Capabilities

### New Capabilities

### Modified Capabilities

- `guest-access`: joining as a guest offers signed-in people to join with the account instead.

## Impact

- Backend: `GET /api/guest/boards/{token}` tells a signed-in person their name and current role; new `POST /api/guest/boards/{token}/join-account` (needs a session). `BoardMembers.join` is shared with invite links. No migration.
- Frontend: `GuestBoardPage` gets the choice; new texts in all eight languages.
