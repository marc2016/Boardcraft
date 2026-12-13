# A page per account in the administration

Issue: #180

## Why

The account list shows one line per account. To answer questions like "which boards would go if we delete this account?" or "when and how did this person sign in lately?", an administrator needs more about one account, without seeing what is on its boards.

## What Changes

- The name of each account in the administration links to a page of its own at `/admin/accounts/<id>`.
- The page shows the account's data (address, roles, ways to sign in, email confirmation, created, last sign-in, sessions), the boards it owns with their names and counts only (elements, members, last change, whether in the bin), and its recent sign-ins.
- The server now keeps the last 20 sign-ins of every account: when, how (password, passkey, single sign-on, registration) and a rough device ("Firefox on Linux") read from the browser's user agent. No IP address.

## Capabilities

### New Capabilities

### Modified Capabilities

- `administration`: a page per account.

## Impact

Server: migration `account_sign_ins`, `AccountSignIns`, `SignInService.signIn` takes the way of signing in, `GET /api/admin/accounts/{id}`. Web app: `AdminAccountPage`, route, link in the account list, texts in eight languages.
