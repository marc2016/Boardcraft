# Page the account list on the server

Issue: #183

## Why

The administration loads every account and searches, filters and sorts them in the browser. On large instances that is slow and sends far more than one screen needs.

## What Changes

- `GET /api/admin/accounts` takes `query`, `filter`, `order`, `offset` and `limit` (at most 100, 50 by default) and answers one page: `{accounts, total, all}`, where `total` counts the accounts that match and `all` every account.
- The account list asks the server for 50 at a time, shows "1–50 of 63" with "Previous" and "Next" when there is more than one page, and starts at the first page again when the search, filter or order changes. Typing waits 250 ms before it asks.
- The filters and orders stay as they are.
- **BREAKING** for scripts that read the list: it is now under `accounts`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `administration`: finding accounts happens on the server, a page at a time.

## Impact

Server: `AccountSearch`, `AdminController.accounts`. Web app: `fetchAccounts`, `AccountsSection`, the browser-side search (`findAccounts`) removed, texts in eight languages.
