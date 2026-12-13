## Decisions

- **One flow for "create" and "invite".** Every created account gets a link to choose its password; email decides only how the link travels. This covers both wishes of the issue without two buttons.
- **Reuse the password reset token** (`PASSWORD_RESET`) with a validity of 7 days instead of 24 hours, so that the existing reset page and endpoint set the first password. `sentByEmail` is true when emailed, so using it confirms the address as for an emailed reset. `welcome=1` in the link only changes the heading.
- **Confirmation**: without email, the address is confirmed at creation, as `createAccount` does for registrations; with email it stays unconfirmed until the link is used.
- **Language** of the new account (and so of the email) is chosen in the dialog, defaulting to the administrator's own.
- **No password set by the administrator**: the administrator never knows the person's password. Passkeys are added by the person after the first sign-in.
- Checks are those of registration (valid address, name, address unused), except that closed registration does not refuse.
