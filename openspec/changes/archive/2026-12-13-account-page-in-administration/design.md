## Decisions

- **Sign-ins are recorded from now on.** Only `last_sign_in_at` existed. A table `account_sign_ins (account_id, at, method, device)` takes one row per sign-in; after each insert, rows beyond the newest 20 of that account are deleted. Deleting the account deletes them (cascade).
- **Method**: `password`, `passkey`, `oidc`, `registration` (signed in straight after registering). `SignInService.signIn` gets it from its caller.
- **Device**: browser and system from the user agent, without versions, such as "Safari on iOS"; unknown parts are left out, so the field may be empty. No IP address, to keep personal data low; the user agent itself is not stored.
- **Boards, names and counts only**: for each board the account owns, its name, number of elements that are not deleted, number of members, last change and whether it is in the bin. No id, no link, no content: administrators get no access to boards through this page.
- **One request**: `GET /api/admin/accounts/{id}` answers `{account, boards, signIns}`; `account` is the same row as in the list. The admin's own account has a page too.
- **Actions stay in the list** for now; the page links back to it.
- Unknown or malformed ids answer 404, like the other admin endpoints.
