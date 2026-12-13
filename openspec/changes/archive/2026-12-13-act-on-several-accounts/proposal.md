# Act on several accounts at once

Issue: #182

## Why

Cleaning up an instance, such as after a workshop with many guest accounts, means disabling or deleting one account after the other through its menu.

## What Changes

- Each account in the list, but the administrator's own, gets a checkbox; the column header selects every account on the page.
- With at least one selected, a bar says how many and offers "Disable", "Enable", "Delete…" and "Clear selection".
- Disable and enable act on the selected accounts that are not yet in that state. "Delete…" asks once, names the accounts and, when they own boards, asks once what happens to all of them.
- Each account is changed by the same request as one by one, so every action goes into the admin log as before. What fails is named; the rest is done.
- The selection is let go when the page, the search, the filter or the order changes.

## Capabilities

### New Capabilities

### Modified Capabilities

- `administration`: acting on several accounts at once.

## Impact

Web app only: `AccountsSection` (checkboxes, bar), `DeleteAccountDialog` for several accounts, texts in eight languages. No change to the server.
