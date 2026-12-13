# Email when a folder is shared with somebody

Issue: #193

## Why

People added to a board get an email (#17); people a folder is shared with (#175) learn of it only when they next open Boardcraft.

## What Changes

- When the owner shares a folder with somebody and the instance sends email, that person gets one email naming the owner, the folder and the role, with a link to the folder, in their language.
- No email for each board that comes with the folder, for unconfirmed or disabled accounts, or for role changes.

## Capabilities

### New Capabilities

### Modified Capabilities

- `folder-sharing`: email to people a folder is shared with.

## Impact

Server: `FolderShares.add` publishes `FolderShared`, `MemberMails` sends it after the commit; email texts `folder.*` in eight languages. No change to the web app.
