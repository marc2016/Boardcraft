# Block disposable email addresses at registration

Issue: #318

## Why

Anybody can register with a throwaway mailbox, use the instance and disappear. Every
account should belong to a person who can be reached at the address, so addresses of
disposable email services are refused when an address is set.

## What Changes

- Boardcraft keeps a pool of disposable email domains: a list bundled with the server,
  taken from the open-source project disposable-email-domains (CC0), which the server
  replaces with a fresh copy from its source once a day. A domain counts with all its
  subdomains.
- Registering, changing the own address, and an administrator creating or editing an
  account refuse an address in the pool with the error `disposable_email`.
- Administrators add their own domains to the pool and allow domains that are wrongly
  listed, on the administration page; the more specific entry wins.
- Existing accounts keep their addresses and keep working.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-accounts`: new addresses of disposable email services are refused.
- `administration`: administrators extend the pool and allow exceptions.

## Impact

- Backend: `DisposableEmailDomains`, `AccountService`, `InstanceSettings`, `AdminController`,
  the bundled `disposable-email-domains.txt` and `scripts/update-disposable-email-domains.sh`.
  The setting `boardcraft.disposable-emails.source` (environment
  `BOARDCRAFT_DISPOSABLE_EMAILS_SOURCE`) names the source; empty switches the daily fetch off.
- Frontend: a section on the administration page, two error texts and two log texts in
  all eight languages.
