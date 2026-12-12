# Proposal

Issue: #24

## Why

Today only an administrator can delete an account. People who no longer want to use Boardcraft have to ask for it, and an instance that respects privacy should let them do it themselves.

## What Changes

- **"Delete account" in the settings.** A new last section on the settings page opens a dialog that says what will happen and asks the person to type their email address to confirm.
- **What becomes of the own boards.** Boards the person owns that have other members are handed over to one of them: the editor who joined first, otherwise the viewer who joined first, who becomes owner. Boards without other members, and boards in the person's trash, are deleted for good. The dialog says how many boards are handed over and how many are deleted before anything happens.
- **Everything else as for an administrator's deletion.** Ways to sign in, sessions, folders and memberships go; what the person drew on other boards stays. All sessions of the account end, and the web app shows the sign-in page with a note that the account was deleted.
- **The last administrator stays.** An administrator can delete the own account only while another administrator who is not disabled exists; otherwise the dialog explains why not and the server refuses.
- **API.** `GET /api/account/deletion` tells what would happen; `POST /api/account/delete` with `{ "email": … }` deletes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-accounts`: new requirement "Deleting the own account".
- `administration`: "An administrator cannot lock the instance" says that it concerns the administration and points to the rule for the own deletion.

## Impact

- Server: `AccountRemoval` (new `deleteOwn`, `ownDeletion`), `AccountController`, `AccountRepository` (count active administrators). No migration.
- Web app: `pages/settings/DeleteAccountSection.tsx`, `lib/api.ts`, sign-in notice.
