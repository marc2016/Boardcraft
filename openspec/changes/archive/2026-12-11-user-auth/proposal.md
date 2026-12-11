# Proposal

## Why

Boardcraft has no accounts: anyone who reaches the address sees the same page, and nothing belongs to anyone. Boards, sharing and collaboration all need to know who is acting. This change adds accounts and sign-in, as the second step of the roadmap agreed in `project-foundation`.

This proposal collects what was decided in exploration. Its open points have been answered by the owner (see "Answered" below); specs, design and tasks are part of this change.

## What Changes

**Accounts and sign-in** (roadmap of `project-foundation`)

- **Registration** with email and password.
- **Passkeys**, offered after registration as an additional way to sign in.
- **Optional OIDC login** with one provider, enabled by configuration. Accounts are created on first login.
- **Password reset** by email when SMTP is configured, otherwise through a reset link that an administrator generates.
- **The first registered user becomes administrator.**
- **Session cookies** for the signed-in state.
- **Brute-force protection** for sign-in.
- Everything except the sign-in and registration pages requires a signed-in user.

**In the app shell** (explored together with `visual-design-and-app-shell`)

- The sidebar entry **"Settings"** leads to the account settings: name, email, password and passkeys. The existing section "Appearance" with the glass-look switch stays on that page.
- An entry **"Administration"** appears in the sidebar only for administrators. Behind it lies user management, at first the list of users and the generation of reset links.
- Sign-in and registration pages use the look of the app: drafting-board backdrop, floating card, glass look.

### Assumptions (proposed by the author, not confirmed by the owner)

- The **account** sits at the foot of the sidebar with name and avatar and opens a small menu with "Sign out".
- The **appearance setting stays per device** in the browser and is not stored with the account.
- The **version display**, which is on the start page today, moves to the sign-in page or an "About" entry once the start page becomes the board overview (see `boards-and-sharing`).
- The interface stays **English**.

### Answered (owner, 2026-12-11)

- **Who may register**: registration is open; an administrator can close and reopen it in the administration. While it is closed, new accounts come only through the OIDC provider.
- **Email verification**: an address must be confirmed through a link when email delivery (SMTP) is configured, and not otherwise.
- **Linking OIDC to an existing account**: never automatically. A first sign-in through the provider with an address that already has an account is refused; the person signs in the usual way and connects the provider in the account settings.
- **Trusting the frontend container**: a technical point, decided in design.md. The public address is a setting (`BOARDCRAFT_BASE_URL`); forwarding headers are used only for the client address and trusted from private networks.

### Scope kept out

- Disabling or deleting accounts and granting the administrator role to further accounts.
- The **version display** stays on the start page and is added to the sign-in page; it moves when `boards-and-sharing` replaces the start page.

## Capabilities

### New Capabilities

- `user-accounts`: how people register, sign in and out, recover access and manage their own account, and how the first administrator comes to be.
- `administration`: what an administrator can see and do that other users cannot: the list of accounts, reset links and the registration setting.

### Modified Capabilities

- `app-shell`: the sidebar gains the account at its foot and the "Administration" entry for administrators; "Settings" gains the account sections; pages other than sign-in and registration require a signed-in user.
- `platform-runtime`: new configuration for the public address, OIDC and SMTP; the client address behind forwarding parts; the sign-in page shows the version to people who are not signed in.

## Impact

- **Backend**: Spring Security, session storage, database tables for users, credentials, passkeys and reset tokens, new migrations; endpoints under `/api/`.
- **Frontend**: pages for sign-in, registration, password reset and account settings; an administration page; the shell learns about the signed-in user.
- **Configuration**: new optional settings for OIDC and SMTP in `deploy/.env.example` and the README.
- **Tests**: the end-to-end tests of the shell need a signed-in state.
- **Depends on**: `visual-design-and-app-shell` and `separate-frontend-and-server`, both implemented.
