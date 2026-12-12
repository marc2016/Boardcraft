# Design

## Context

`AccountRemoval.delete` deletes an account for an administrator and either transfers its boards to the administrator or deletes them. `AccountService.other` refuses acting on the own account, which keeps the instance from losing its last administrator. `board_members` has one owner per board (`board_members_owner_key`) and `added_at`.

## Decisions

- **Hand over instead of asking.** A person leaving cannot sensibly pick a new owner for every board, and deleting shared boards would take work away from others. The new owner is the member with the highest role who joined first (`ORDER BY role = 'editor' DESC, added_at, account_id`). The old owner's row goes first, then the new owner's row is set to `owner`, as in the transfer for administrators. Each handed-over board gets a `BoardChanged`, so that open tabs learn of the new roles.
- **Boards in the trash are deleted,** also when they have members: they were already given up by their owner.
- **Confirmation by typing the email address,** compared without case. It works for accounts with a password, a passkey or OIDC alike; the session already proves who it is. A wrong address is refused with `confirmation_mismatch`.
- **The last administrator.** `deleteOwn` refuses with `last_administrator` when the account is an administrator and no other administrator without `disabled_at` exists. The preview returns `lastAdministrator: true`, and the dialog shows the reason instead of the button.
- **Preview endpoint.** `GET /api/account/deletion` → `{ handedOver, deleted, lastAdministrator }`, computed with the same queries, so the dialog's numbers match.
- **After deleting** the server ends all sessions of the account (`AccountService.delete` already does). The web app clears its account state and goes to `/sign-in?deleted=1`, which shows "Your account has been deleted."
- **`AccountService.delete` keeps its guard** for administrators; the own deletion calls a new `AccountService.deleteOwn(accountId)` without `other`.

## Risks

- A handed-over board goes to someone who may not expect it. The dialog says so; the new owner can delete it or give it away.
