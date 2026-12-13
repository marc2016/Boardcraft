# Administrators edit an account

Issue: #179

## Why

Administrators can disable, delete and sign out accounts, but cannot fix them: a typo in a name or address, a person who never got the confirmation mail, a lost passkey or an OIDC identity that moved to another account all need the person or the database today.

## What Changes

- An administrator can change the display name and the email address of another account. An address an administrator sets counts as confirmed only when they say so.
- An administrator can mark the email address of another account as confirmed.
- An administrator can see the passkeys of another account and remove one, and can disconnect its OIDC identity, as long as the account keeps a way to sign in.
- Each of these changes goes into the admin log.
- The account menu in the administration gains "Edit account…", which opens a dialog for all of this.

## Capabilities

### Modified Capabilities

- `administration`: editing another account.

## Impact

- API: `PATCH /api/admin/accounts/{id}`, `GET /api/admin/accounts/{id}/passkeys`, `DELETE /api/admin/accounts/{id}/passkeys/{passkey}`, `DELETE /api/admin/accounts/{id}/oidc`; new admin log actions `edited`, `passkey_removed`, `oidc_disconnected`.
- Frontend: `EditAccountDialog` on the administration page.
- No migration.
