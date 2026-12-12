# Find accounts and sign them out

Issue: #53

## Why

The administration is one table of all accounts. That works for a handful of people but not for an instance with many: there is no way to find someone, to see who is signed in, or to end someone's sessions without disabling the account. Issue #53 lists many extensions; this change does the first part and splits the rest into issues #178 to #183.

## What Changes

- Above the list: a search over name and email address, a filter (administrators, disabled, email not confirmed, never signed in, signed in now, by sign-in method) and an order (name, last sign-in, created, boards). The list says how many of all accounts it shows.
- The list shows how many sessions each account has.
- "Sign out everywhere" in an account's menu ends all its sessions without disabling it, for other accounts only, and is written to the admin log.

## Capabilities

### New Capabilities

### Modified Capabilities

- `administration`: finding accounts; sessions in the list; signing an account out everywhere.

## Impact

Server: `AccountSessions.counts`, `sessions` in the account rows, `POST /api/admin/accounts/{id}/sign-out`, admin log action `signed_out`. Web app: `accountSearch.ts`, `AdminPage`, `AdminLogSection`. No migration.

Split off: #178 create and invite, #179 edit an account, #180 a page per account, #181 administrators from the environment or OIDC, #182 several accounts at once, #183 paging on the server.
