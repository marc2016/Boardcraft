## Why

An instance with more than a handful of people cannot be run with what the administration offers today. An account that should no longer get in stays usable for ever, only the first account is administrator, and a board stays with the person who created it even when that person has left.

## What Changes

- An administrator can disable and enable an account. A disabled account is signed out at once and cannot sign in in any way; its boards and memberships stay.
- An administrator can delete an account. When the account owns boards, the administrator chooses whether to take them over or to delete them with the account.
- An administrator can make another account an administrator and take the role away again.
- An administrator cannot disable or delete the own account or give up the own role, so an instance always keeps an administrator who can sign in.
- The list of accounts shows whether an account is disabled and how many boards it owns.
- The owner of a board can make another member the owner and becomes an editor.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `administration`: the list of accounts shows more; disabling, deleting and the administrator role are new.
- `user-accounts`: a disabled account cannot sign in and has no signed-in state.
- `board-sharing`: the owner of a board is no longer fixed; ownership can be transferred to a member.

## Impact

- Server: one migration (`accounts.disabled_at`), `AccountService`, `AdminController`, the security context, `BoardMembers`, `BoardController`.
- Web app: the administration page, the board settings dialog, the sign-in page (one new message), `lib/api.ts`.
- API: `PUT /api/admin/accounts/{id}/disabled`, `PUT /api/admin/accounts/{id}/admin`, `DELETE /api/admin/accounts/{id}?boards=transfer|delete`, `PUT /api/boards/{id}/owner`; `disabled` and `ownedBoards` in the rows of `GET /api/admin/accounts`.
- README: the three items leave the to-do list.
