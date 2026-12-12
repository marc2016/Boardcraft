# Proposal

Issue: #57

## Why

Registration asks for a password, and only afterwards offers to add a passkey. Someone who wants to use a passkey still has to make up a password they will never use, which is extra work and leaves a weaker way into the account. A person should be able to create an account with a passkey alone.

## What Changes

- The registration page offers to create the account with a passkey when the browser supports passkeys. The person gives an email address and a name, confirms in the browser's passkey dialog, and the account is created with that passkey and without a password.
- Registering with a password stays possible as the other way, and is the only way in browsers without passkey support.
- The account is created only once the passkey has been accepted: a cancelled or failed passkey dialog leaves no account behind.
- Everything else about registration stays as it is: registration must be open (or no account exists yet), the email address must be unused, the first account becomes administrator, and when email delivery is configured the address must be confirmed before the first sign-in, which then works with the passkey.
- An account must keep at least one way to sign in. Removing a passkey is refused when it is the last one and the account has neither a password nor a connected OIDC provider. Today nothing prevents this; accounts without a password make it matter.
- A signed-in person can remove the password of an existing account in the settings, as long as a passkey or a connected OIDC provider remains. Removing it asks for the current password and signs the person out on other devices. A password can be set again at any time.
- A person whose account has no password and who lost their passkeys regains access through a password reset link, as today: setting a password through the link works for accounts that never had one.
- The offer to set up a passkey right after registration is not shown to someone who just registered with a passkey.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-accounts`: registration no longer requires a password when a passkey is created instead; the passkey requirement gains the rule that the last way to sign in cannot be removed; the offer after registration applies only to registration with a password; the password reset covers accounts without a password; a person can remove the password as long as another way to sign in remains.
- `app-shell`: the registration page offers creating the account with a passkey and with a password; the settings section "Password" offers removing the password.

## Impact

- Backend: two new public endpoints for the two steps of registering with a passkey (options, then the created passkey), next to `POST /api/auth/register`; account creation and storing the passkey happen in one transaction. A new endpoint to remove the password of the signed-in account. The check that keeps a way to sign in, shared by removing a passkey, removing the password and disconnecting the OIDC provider. The registration endpoints live under `/api/auth/`, which is public already; the removal lives under `/api/account/` and needs a signed-in person.
- Frontend: `RegisterPage` gets the passkey path and the password path; `lib/api.ts` gets the three calls; `PasswordSection` offers removing the password; `PasskeysSection` and `PasswordSection` show the refusal when the last way in would be removed.
- Tests: `PasskeyTests` (with the software authenticator), `AccountTests` and the register and settings page tests. Registering with a passkey in a real browser is tested by hand; automated browser tests against the real server are issue #5.
- No change to the database schema: accounts without a password exist already (OIDC accounts).
