# Design

## Context

See proposal.md for why. What exists today:

- `AuthController.register` takes email, name and password; `AccountService.register` checks them, inserts the account (with a password hash) and either signs the person in or sends a confirmation link.
- `Passkeys` runs the two passkey ceremonies with Spring Security's `Webauthn4JRelyingPartyOperations`: adding a passkey to the signed-in account (`creationOptions`, `add`) and signing in (`requestOptions`, `authenticate`). The options of the first step wait in the HTTP session and are used once.
- `PasskeyAccounts` presents accounts as WebAuthn user entities; the user handle is derived from the account ID (`PasskeyRepository.userHandle`). Its `save` does nothing: accounts are never created as a side effect of a passkey.
- `PasskeyRepository.save` inserts into `passkeys`, whose `account_id` refers to `accounts`, so the account row must exist before the passkey is stored.
- Accounts without a password exist already (first sign-in through OIDC); `Account.hasPassword()`, `requireCurrentPassword` and `changePassword` handle them. `disconnectOidc` refuses to remove the last way in; removing a passkey has no such check.
- `changePassword` checks the current password and ends the other sessions; there is no way to remove a password.
- `/api/auth/**` is public in `SecurityConfiguration`; data-changing requests still need the CSRF proof, which the web app sends.
- The web app's `auth.signedIn(account, { offerPasskey })` decides whether the passkey offer follows registration.

## Goals / Non-Goals

**Goals:**

- One flow that creates the account and its first passkey together, with no account left behind when the passkey step fails.
- Let a person remove the password of an existing account, guarded by the same rule that keeps a way to sign in.
- Reuse the existing checks (`checkedEmail`, `checkedName`, `registrationOpen`, `requireUnused`, confirmation mail, first-account administrator) instead of copying them.

**Non-Goals:**

- Conditional UI / autofill for passkeys on the registration page.
- Changes to OIDC sign-in.

## Decisions

### Two endpoints under `/api/auth/register/passkey`

- `POST /api/auth/register/passkey/options` with `{ email, name }`: runs the registration checks (open, address valid and unused, name valid) and answers with the creation options as JSON. In the session it keeps the pending registration: the new account ID, the normalised address, the name and the options.
- `POST /api/auth/register/passkey` with `{ name: label, credential }`: takes the pending registration from the session (once, like the other ceremonies), and in one transaction inserts the account without a password, verifies the credential and stores the passkey. Then the same answer as `POST /api/auth/register`: signed in, or `confirmationRequired`.

Checking in the first step means the browser dialog does not open for an address that is already taken. The second step checks again, because another registration may have taken the address in between; the unique index on the address catches the race as today (`DuplicateKeyException` → `email_in_use`).

*Alternative:* create the account in the first step and delete it if no passkey follows. Rejected: a cancelled dialog would leave an account that blocks the address and has no way in until a cleanup removes it.

*Alternative:* one endpoint with email, name and credential, with options handed out by an anonymous endpoint. Rejected: the options must carry the user entity of the future account (its handle is the account ID), so the server has to know the account before it creates them.

### Creation options for an account that does not exist yet

`Webauthn4JRelyingPartyOperations.createPublicKeyCredentialCreationOptions` looks the user up by the authentication's name and, when it finds none, makes up a random user handle. That handle would not lead back to the account. For registration, `Passkeys` therefore builds the user entity from the pending account ID (`PasskeyRepository.userHandle(id)`, the address as name, the display name) and makes sure the options carry it — either by letting `PasskeyAccounts` answer `findByUsername` for the pending registration, or by building the options with the library's builder using the same settings as the existing customizer (resident key required, user verification preferred). The first task settles which, with a test that the stored passkey's handle maps to the new account.

`registerCredential` takes the user from the options, so storing works unchanged once the account row is inserted earlier in the same transaction. If verification fails, the exception rolls the account back.

### Shared registration logic in `AccountService`

`register` is split into a check step (`prepareRegistration(email, name)`, returning address and name, throwing the existing errors) and a create step that takes an optional password hash. Password registration calls both with a hash; passkey registration calls the check in step one and the create in step two. The confirmation mail and the first-account rule live in the create step, so both paths behave the same.

### Last way to sign in

`AccountController.removePasskey` checks, before deleting, that the account keeps a password, an OIDC subject, or another passkey; otherwise it answers `409 last_sign_in_method`, the same code `disconnectOidc` uses. The check sits in `AccountService` next to `disconnectOidc`, so both rules are in one place.

### Removing the password

`POST /api/account/password/remove` with `{ currentPassword }`. POST rather than DELETE because the request carries a body, which some proxies drop from DELETE. `AccountService.removePassword` checks the current password with `requireCurrentPassword`, then the shared last-way-in check (a passkey or an OIDC subject must remain; the password itself does not count here), sets the password hash to null and ends the other sessions with `sessions.endOthers`, like `changePassword`. The answer is the updated `AccountView`, so the web app sees `hasPassword: false`.

Asking for the current password keeps a session that someone else took over from stripping the account of its password. Ending the other sessions matches what changing the password does.

*Alternative:* allow removal without the current password, since a passkey is a stronger proof. Rejected for consistency with changing the email address and the password, which both ask for it.

The shared check becomes one method in `AccountService`, e.g. `requireOtherWayToSignIn(account, without)`, used by `removePassword`, by removing a passkey and by `disconnectOidc`, which keeps its code `last_sign_in_method`.

### Web app

`RegisterPage` shows email and name with the primary button "Create account with a passkey" when `passkeysSupported()`, and a secondary "Use a password instead" that reveals the password field and the existing submit. Without support it shows today's form. The passkey path calls the two endpoints with `createPasskey` in between; a cancelled dialog (`passkeyCancelled`) shows a short note and keeps the values. After success it calls `auth.signedIn(account, { offerPasskey: false })`. The passkey label defaults to the name the browser suggests through `passkeyName`, as when adding one in settings.

`PasswordSection` gets, for an account with a password, a secondary action "Remove password" that asks for the current password and calls the new endpoint. On success it updates the account, so the section switches to its existing "no password yet" state with "Set password". A `last_sign_in_method` refusal is shown in the section.

## Risks / Trade-offs

- [The library's creation-options path may not accept a user that is not in the repository] → First task proves it with `SoftwareAuthenticator` in `PasskeyTests`; the fallback is building the options with the builder.
- [Someone uses the options endpoint to find out whether an address has an account] → The plain registration already tells this; nothing new is revealed. Registration being closed still refuses both steps.
- [Session holds the pending registration only for the current tab] → Starting again in another tab replaces it; the second step then fails with `passkey_expired` and the page asks to try again.
- [A person removes the password and later loses all passkeys] → Accepted: the reset link sets a password again, as for accounts that never had one.
- [A passkey-only person loses all passkeys] → The password reset link sets a password (scenario added); without email delivery an administrator creates the link, as for passwords today.

## Migration Plan

No schema change and no data migration. Rollback is reverting the release; accounts created without a password stay usable through their passkeys and the reset link.
