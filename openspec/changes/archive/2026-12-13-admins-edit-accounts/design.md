# Design

## Decisions

- **Own account excluded.** Like the other administrator actions, editing goes through `AccountService.other`, which refuses the own account (`own_account`). The own account is edited in the settings, with the current password.
- **Email without confirmation mail.** An address set by an administrator is written directly (no confirmation mail to the new address); it is unconfirmed unless the request also says `emailConfirmed: true`. Rationale: the administrator is fixing a record and can vouch for it; sending mail would surprise the person.
- **Confirming only.** `emailConfirmed` can only be set to true; taking a confirmation away has no use.
- **Never without a way to sign in.** Removing a passkey or the OIDC identity is refused (`last_sign_in_method`) if neither a password, another passkey nor the OIDC identity remains. The administrator can send a password reset link first.
- **Sessions stay.** Editing does not end sessions; "Sign out everywhere" does that.
- **Log entries** carry what changed: `edited` with the changed fields (`name`, `email`, `emailConfirmed`), `passkey_removed` with the passkey's name, `oidc_disconnected`.
