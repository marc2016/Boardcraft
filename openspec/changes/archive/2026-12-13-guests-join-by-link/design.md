# Design: Guests who join a board through a link

## Context

Every way onto a board today goes through an account: the REST API under `/api/**` and the board socket under `/ws/boards/{id}` require a Spring Security authentication (`AccountAuthentication`), and `BoardRooms` identifies every connection by an account id. The only exception is the note inbox (#114): `/api/guest/inboxes/{token}` is public, reads two strings and adds notes.

Many tables point to `accounts` (element `updated_by`, reactions, comments, parkings, history, timers). A guest has no row there.

## Goals / Non-Goals

**Goals**
- Guests reach exactly one board, live, with the role of their link, and nothing else.
- No existing signed-in endpoint changes who it lets in.
- The owner can end any guest's access at once; an administrator can end all of them.

**Non-Goals**
- Guests turning into members, or guest accounts that sign in.
- Reactions, comments and parking for guests (their tables need an account; can follow later as its own issue).
- Limits shared across several server instances (#19).

## Decisions

### 1. A guest is not an account and never holds an authentication

Guests get no `Authentication` in the security context. Each guest carries one cookie per link, named `BG_<link id>`: Path `/`, HttpOnly, SameSite=Lax, Secure where the instance is HTTPS, Max-Age until the link ends (30 days for links until revoked, renewed on each join). Its value is `<guest id>.<secret>`; the server stores only a SHA-256 hash of the secret in `board_guests`.

Because guests never hold an authentication, `/api/**` (except `/api/guest/**`) and `/ws/boards/**` refuse them unchanged. That is the main safety property and is tested explicitly.

Alternative rejected: guest rows in `accounts`. It would make every foreign key work, but every query over accounts (admin list, member search, mails, sign-in) would have to exclude them, and one forgotten filter leaks or opens something.

### 2. Tables

```
board_guest_links (id uuid pk, board_id fk boards cascade, role 'editor'|'viewer',
                   token text unique, created_by fk accounts set null,
                   created_at, ends_at timestamptz null, unique (board_id, role))
board_guests      (id uuid pk, link_id fk board_guest_links cascade, name text,
                   secret_hash bytea, joined_at, last_seen_at)
board_history     + guest_name text null
```

Revoking deletes the link row; guests go with it (cascade), so a revoked link can never come back. Expiry is `ends_at <= now`. Removing one guest deletes its row. A link is valid when: the row exists, `ends_at` is null or in the future, the board is not in the trash, and the instance flag `guest_links` is on.

Tokens: 32 random bytes, URL-safe Base64, like invite links. They are kept in plain text so the owner can copy the link again (as for invite links); the guest secret is hashed because nobody needs to read it back.

### 3. Endpoints

Public, under the existing permit of `/api/guest/**`, CSRF as everywhere:

- `GET /api/guest/boards/{token}` → `{ boardName, role, endsAt, guestName }` or 404 `guest_link_invalid`; `guestName` is set when the request carries a valid cookie for this link.
- `POST /api/guest/boards/{token}/join` `{ name }` → sets the cookie, 201. 429 `too_many_joins` after 20 per address in 10 minutes.
- `GET /api/guest/boards/{token}/board` (cookie required) → name, background, role, note size, videos flag; no members, no links.
- `GET /api/guest/boards/{token}/images/{imageId}` (cookie required) → the image only if it belongs to that board.

Owner, signed in, under the existing board controller:

- `GET|POST /api/boards/{id}/guest-links` (`{ role, lifetime: '1d'|'7d'|'30d'|'none' }`), `DELETE /api/boards/{id}/guest-links/{linkId}`, `DELETE /api/boards/{id}/guests/{guestId}`. Owner only; refused with 409 `guest_links_off` while the flag is off.
- `GET /api/boards/{id}/guest-links` answers `{ available, links }` with the guests of each link, so that the board details stay as they are; the settings dialog asks for it only for the owner and leaves the section out on any failure (an older server).

Admin: `guestLinks` in `/api/admin/settings`, logged like the other switches.

### 4. The guest socket

`/ws/guest/{token}` is permitted in the security configuration; its handshake checks the origin like the board socket, then the cookie for this link, link validity, and the guest limit of 30 connected guests on the board. `BoardRooms.joinGuest` creates a `Connection` with `accountId = null`, `guestId`, the guest's name, no picture, and the link's role. The `person` payload carries `guest: true`, a `guestId` and `accountId: null`; the web app keys guests by `guest:<guestId>`. A full board closes the socket with 4429, which the web app shows as "too many guests".

Inside `BoardRooms`, every message type is checked against a list: guests may send cursor, selection, element puts and deletes (editor links only), undo/redo of their own changes, timer start/pause/reset (editor links only), video playback follow. Everything else (reactions, comments, parking, inboxes, history, live reactions) is refused with `forbidden` for guests. Element writes pass `null` as account and the guest name to the history.

The minute recheck and every board change event recheck guest connections too: link still valid, guest row still there, flag on. Revoking, removing a guest, changing the flag and moving a board to the trash publish an event that rechecks at once, so the "within a few seconds" holds.

### 5. Frontend

- Route `/guest/:token`, outside `RequireAccount`: loads the link, shows the board name, role and a name field (remembered in `localStorage`), joins, then renders `BoardScreen` with a `guest` flag and the socket address `/ws/guest/{token}`.
- `BoardScreen` in guest mode takes images through `/api/guest/boards/{token}/images/{id}`, and hides Share, the board menu, time machine, PDF export, comments, reactions, parking and inbox controls, and image/file/video tools; a view link shows no editing tools at all.
- People island: "Guest" tag next to guest names.
- Board settings (owner, flag on): a "Guest links" section with the two roles, lifetime choice, copy and revoke, and the guests of each link with "Remove".
- Admin page: switch "Guest links", off by default.
- All new texts in the eight languages, informal address.

### 6. Limits

A `GuestJoinLimits` component like `GuestLimits`: 20 joins per address in 10 minutes, in memory. 30 connected guests per board, counted in the room. Message size and live-reaction limits are those of members.

## Risks / Trade-offs

- **Leaked link** → anyone with it is on the board until it ends. Mitigated by the lifetime (default 7 days), revoke, per-guest removal, the admin switch, and the 30-guest cap.
- **Abuse by a guest with an edit link** (deleting everything) → undo and the board history keep everything restorable; the owner removes the guest.
- **Cookie theft** → HttpOnly, SameSite=Lax, Secure on HTTPS; the secret is hashed in the database.
- **Per-instance limits** with several server instances (#19) → each counts on its own, as for guest notes.
- **Forgotten refusal in `BoardRooms`** → guests are checked by an allow-list of message types, not a deny-list, and a socket test sends every message type as a guest.

## Migration Plan

One Flyway migration (next free number). The flag `guest_links` is off when it has no row, so existing instances stay closed until an administrator switches it on. Rollback: dropping the two tables and the column; nothing else depends on them.
