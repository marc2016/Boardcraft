# Proposal: Guests who join a board through a link without an account

Issue: #13

## Why

Boards are often worked on with people who will never sign up: a customer in one workshop, a speaker's audience, a partner for a week. Today every person on a board needs an account, so the owner either creates accounts for them or does the work for them. A guest link lets such people open the whole board in their browser, live, with a name of their choice, while the owner keeps control of how long and what they may do.

The QR note inbox (#114) already lets guests without an account add notes to one place on a board. It shows guests nothing of the board. This change is the other half: the whole board, live, for a limited time.

## What Changes

- **Guest links.** The owner can create one guest link to view and one guest link to edit a board, in the board settings. Each link has a lifetime the owner picks when creating it (1 day, 7 days as default, 30 days, or until revoked). The owner can copy and revoke it. Revoking, expiry, the board going to the trash or an administrator switching guest links off ends every guest of that link at once.
- **Joining as a guest.** Whoever opens a guest link, signed in or not, is asked for a name (1 to 40 characters) and joins the board live, with the role of the link. A signed-in user may instead join as a member through an ordinary invite link; a guest link never makes anybody a member.
- **What guests may do.** Guests with a view link see the board live, like viewers, but without reactions. Guests with an edit link change elements like editors. Guests never see members, email addresses, links, the board settings or the time machine; they cannot rename, delete, copy, export, upload images, files or videos, comment, react, park or open note inboxes.
- **Guests are visible.** Guests appear among the people on the board with their name and the tag "Guest". The owner sees the guests of each link in the board settings and can remove one at once. Changes by guests are attributed to the guest's name in the history.
- **Administrator switch.** A new instance setting "Guest links", **off** on a new instance. While it is off, no guest links can be created and existing ones do not work; switching it on brings existing, unexpired links back.
- **Limits.** At most 20 joins per network address in 10 minutes, at most 30 guests on one board at the same time, and the same message limits as for members.
- **Separate from accounts.** A guest is not an account: guests have their own cookie and their own endpoints, and every existing signed-in endpoint stays closed to them.

## Capabilities

### New Capabilities

- `guest-access`: guest links, their lifetime and revocation, joining as a guest, what guests may and may not do on a board, how guests are shown and removed, and the limits that protect boards and the instance.

### Modified Capabilities

- `board-sharing`: "Access requires membership" gains the guest link as a second narrow exception; "Board settings are graded by role" gains guest links and the list of guests for the owner.
- `administration`: a new switch for guest links, off by default.

## Impact

- Backend: migration with the tables `board_guest_links` and `board_guests` and a `guest_name` column in the board history; a `GuestLinks` service; a public controller under `/api/guest/boards/**`; a second WebSocket path `/ws/guest/{token}` with its own handshake; guest connections in `BoardRooms` (no account id) with the refusals listed above; a new flag in `InstanceSettings`; owner endpoints under `/api/boards/{id}/guest-links`.
- Frontend: a public route `/guest/:token` with the name prompt and the board in guest mode; guest links and guests in the board settings dialog; the "Guest" tag in the people island; the admin switch; new texts in all eight languages.
- Security: the second way onto a board without an account, after the note inbox. Guests never hold a Spring Security authentication, so `/api/**` and `/ws/boards/**` stay closed to them by construction.
- Related: #114 (note inbox, reuses its rate limiter style and public path prefix), #19 (several server instances: limits are per instance).
