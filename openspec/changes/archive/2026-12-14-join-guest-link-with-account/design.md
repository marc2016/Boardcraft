## Context

Guest links (#13) let anybody onto a board without an account. Membership is the only source of access for accounts (`BoardAccess`), and invite links already turn an account into a member with a role (`InviteLinks.accept`).

## Goals / Non-Goals

**Goals:** let a signed-in person who opens a guest link choose between joining with the account and joining as a guest.

**Non-Goals:** memberships that end with the link (Marc chose lasting memberships); changing how guests themselves work.

## Decisions

- **Join with the account = accept an invitation with the link's role.** The rule "never lower a role, a membership through a folder becomes direct" moves from `InviteLinks.accept` into `BoardMembers.join`, used by both. An owner who opens their own link stays owner.
- **Only while the link works.** `GuestLinks.joinWithAccount` goes through `require(token)`, so the admin switch, the end of the link, a revoke and the trash all answer "no longer valid" (404), as for guests.
- **The membership lasts.** It is an ordinary membership, removed in the list of members. No column ties it to the link.
- **Security.** `/api/guest/**` is open to everybody; `/api/guest/boards/*/join-account` is matched first and needs a session. The describe endpoint reads the principal if there is one and adds `account: {name, currentRole}`; anonymous callers get `account: null`, so nothing about accounts leaks.
- **Page.** With `account` present and no guest cookie, the page shows two buttons, each with a line that explains it; "Join with my account" goes to `/b/<id>`. A browser that already joined as a guest still goes straight to the board.

## Risks / Trade-offs

- A person who joins a view link with the account keeps viewing after the link ends; the owner has to remove them. Accepted by Marc.
