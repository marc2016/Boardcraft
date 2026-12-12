# Proposal

Issue: #25

## Why

Administrators can disable and delete accounts, grant their own role to others and change how the instance behaves. Nothing records who did that. When several people administer an instance, or when someone asks why their account was disabled, there is no answer. A log of administrator actions is the usual minimum for accountability.

## What Changes

- **Every administrator action is logged** after it succeeded: disabling and enabling an account, granting and revoking the administrator role, creating a password reset link, deleting an account (with the number of owned boards and the choice for them), and changing a setting of the instance (only the values that really changed).
- **An entry keeps who, when, what and to whom**, with the names and addresses as they were, so that it stays readable after an account is gone.
- **A "Log" section on the administration page** lists the entries newest first, 50 at a time, with "Show older" and "Refresh".
- **API:** `GET /api/admin/log?before=<id>&limit=<n>` (at most 100), for administrators only.
- Refused actions and the person's own account deletion (#24) are not administrator actions and are not logged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `administration`: new requirements "Log of administrator actions" and "Reading the log".

## Impact

- Server: migration `V14__admin_log.sql`, `accounts/AdminLog.java`, `AdminController`.
- Web app: `pages/AdminLogSection.tsx`, `lib/api.ts`, administration mocks for e2e.
