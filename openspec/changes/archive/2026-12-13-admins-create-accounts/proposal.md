# Administrators create accounts and invite people

Issue: #178

## Why

While registration is closed, the only way to get a new person onto an instance is to open registration for a moment. Administrators want to create an account for somebody and invite them directly.

## What Changes

- "Add account…" in the account list opens a dialog for name, email address and the language of the invitation. It works whether registration is open or closed.
- The new account has no password yet. Its owner chooses one through a link that works once and for 7 days, at `/reset-password?welcome=1&token=…`, where the page reads "Choose your password".
- When the instance sends email, the link goes to the person by email (subject "<admin> invited you to Boardcraft", in the chosen language) and using it confirms the address. Without email the dialog shows the link once to copy and pass on, and the address counts as confirmed, as for registrations on such an instance.
- The admin log records "created <account>" or "created <account> and sent an invitation".

## Capabilities

### New Capabilities

### Modified Capabilities

- `administration`: creating accounts for other people.

## Impact

Server: `POST /api/admin/accounts`, `AccountService.invite`, admin log action `created`, email texts `invite.*` in eight languages. Web app: `AddAccountDialog`, admin log text, the welcome heading of the reset page, texts in eight languages.
