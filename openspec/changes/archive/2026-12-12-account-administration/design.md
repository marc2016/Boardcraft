## Context

Sessions hold only the account's ID, and `AccountSecurityContextRepository` reads the account on every request. An account that is gone is therefore signed out at once. Live connections of boards are checked against the session table once a minute and whenever a `BoardChanged` event is published for their board. Every way to sign in ends in `SignInService.signIn`. A board's owner is the one row in `board_members` with the role `owner`, kept unique by a partial index.

## Goals / Non-Goals

**Goals:**

- Disabling takes effect on the next request and on open boards without waiting for the minute.
- An instance never loses its last administrator who can sign in.
- Deleting an account never destroys other people's work without the administrator having chosen that.

**Non-Goals:**

- People deleting their own account.
- An administrator reaching boards they are not a member of. Membership stays the only source of access.
- A log of what administrators did.
- Choosing per board what happens to it when its owner is deleted, or choosing another account than the administrator's to take the boards.

## Decisions

### Disabled is a time stamp on the account

`accounts.disabled_at timestamptz`, null for usable accounts. `AccountSecurityContextRepository` treats a disabled account like a missing one, so every request of an existing session is "not signed in". Disabling also deletes the account's sessions, which is what the live connections are checked against, and asks the rooms to recheck. `SignInService.signIn` refuses a disabled account with `account_disabled` (403); because every way to sign in ends there, none can be forgotten. With a password this is reached only after the password was right, so a wrong password still gives the same answer for every address.

Alternative considered: deleting only the sessions and checking at sign-in. A session created in the same instant would survive; the check per request closes that.

### The own account is the guard for the last administrator

Disabling, deleting and taking the role away are refused for the account that makes the request (`own_account`, 409). The acting account is an administrator who is signed in, so after any of these actions at least that one remains. This needs no counting and has no race between two administrators acting on each other: both requests are made by usable administrators, and the worst outcome is that each removed the other's role or account, which is refused for whoever comes second because that account is no longer an administrator.

### Deleting: `boards=transfer` or `boards=delete`

`DELETE /api/admin/accounts/{id}?boards=…`. The parameter is required when the account owns boards (`boards_choice_required`, 409, otherwise) so that no client deletes boards by leaving something out. Boards in the trash count as owned.

- `transfer`: for every owned board the account's membership is deleted and the administrator becomes owner: an existing membership is raised, otherwise one is added at the top level of the administrator's overview. Boards in the trash move to the administrator's trash.
- `delete`: the owned boards are deleted for good, for all their members.

Then the account row is deleted; passkeys, links, folders and memberships go with it by the existing cascades, and `last_edited_by` and similar columns become null. The sessions are deleted and `BoardChanged` is published for every board the account was a member of, so open boards drop the person, show the new owner or close.

All of it runs in one transaction in a new service `AccountAdministration` in the `boards` package, because it needs both accounts and boards and `boards` already depends on `accounts`.

### Transferring a board

`PUT /api/boards/{id}/owner` with `{ "accountId": … }`, for the owner only. The target has to be a member already and must not be disabled (`account_disabled`, 409). In one transaction the owner becomes editor and the target owner, in this order because of the unique index. `PATCH …/members/{id}` keeps refusing the role `owner`, so a role control can never transfer a board by accident. Invite links stay as they are.

### Web app

The administration table gets a menu per row ("Make administrator" / "Remove administrator role", "Disable account" / "Enable account", "Delete account…") beside the button for the reset link; the row of the own account offers only the reset link. A disabled account carries a "Disabled" badge. The delete dialog names the account and, when it owns boards, asks with two radio buttons what happens to them, with "Take over the boards" chosen. The list is loaded again after every action.

In the board settings dialog the owner gets "Make owner" in the row of every other member, behind a confirmation that says the owner becomes an editor. After it the dialog shows what an editor sees.

The sign-in page shows "This account is disabled. Ask an administrator of this instance." for `account_disabled`, also when the OIDC provider leads back with that error.

### What changed while building

- The service that deletes an account is `AccountRemoval`. Disabling and the administrator role are in `AccountService`, which owns the account's columns.
- Ending all sessions of an account publishes `SessionsEnded`, and the rooms recheck that person's connections on it. This also closes open boards at once after a password reset, which waited for the minute before.
- The "Reset link" button stayed where it was; the menu with the other actions is a button beside it ("More actions for …"). The row of the own account has no menu.
- The table has a column "Boards", and "Created" shows the day only, to make room for it.
- The question before a board is handed over is asked in place inside the board settings, like the one before leaving or deleting, not in a second dialog. It is scrolled into view.
- On a narrow screen the controls of a member go below the name. With the third button the row no longer fitted, and the dialog could be moved sideways; the contrast test found it.
- The badge "Administrator" is white on the primary colour. The tinted badge it was before had a contrast of 4.35:1 on glass, which no test had measured.
- The live connections are tested in `AccountAdministrationTests`, next to the actions that close them, not in `WhiteboardTests`.

## Risks / Trade-offs

- A disabled person learns that the account is disabled once the password was right → accepted; it tells them whom to ask.
- An administrator who takes over many boards gets them all on the top level of the overview → accepted; they can be filed, handed on or deleted there.
- Two administrators can remove each other's role until one remains → the remaining one is always usable, which is the goal.

## Migration Plan

`V5__disabled_accounts.sql` adds the nullable column. No data changes. Rolling back the application leaves an unused column.
