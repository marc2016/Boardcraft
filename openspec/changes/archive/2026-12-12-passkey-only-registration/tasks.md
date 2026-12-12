# Tasks

## 1. Backend: create an account with a passkey

- [x] 1.1 Split `AccountService.register` into a check step (open, address valid and unused, name valid) and a create step that takes an optional password hash and keeps the confirmation mail and the first-account rule; verify the existing registration tests in `AccountTests` still pass unchanged
- [x] 1.2 Add to `Passkeys` the two registration steps: options for a pending account whose user handle is derived from the new account ID, kept in the session with address and name; and the second step that inserts the account without a password and stores the passkey in one transaction; verify with a `PasskeyTests` case (software authenticator) that the stored passkey signs in to the new account
- [x] 1.3 Add `POST /api/auth/register/passkey/options` and `POST /api/auth/register/passkey` to `AuthController`, answering like `POST /api/auth/register`; verify with tests for: success without email delivery (signed in, no password), address in use in step one, address taken between the steps, registration closed, first account becomes administrator, a failed or missing credential leaves no account, and an expired or reused pending registration
- [x] 1.4 Verify with a test in `EmailTests` that with email delivery the account is created with the passkey, a confirmation link is sent, passkey sign-in is refused before confirming and works after it

## 2. Backend: keep a way to sign in

- [x] 2.1 Refuse removing the last passkey of an account without password and OIDC subject with `409 last_sign_in_method`, checked in `AccountService` next to `disconnectOidc`; verify with `PasskeyTests` cases for the refusal and for removal when a password, another passkey or an OIDC subject remains
- [x] 2.2 Verify with a test that an account registered with a passkey can set a password through a reset link and then signs in with the password and with the passkey
- [x] 2.3 Add `POST /api/account/password/remove` with `AccountService.removePassword` (current password required, shared last-way-in check, other sessions end), and move the passkey and OIDC checks onto the same shared check; verify with `AccountTests` cases for: removal with a passkey left (old password no longer signs in, other sessions ended, current one continues), wrong current password, refusal without passkey and OIDC, setting a password again afterwards, and the unchanged `disconnectOidc` refusal

## 3. Web app

- [x] 3.1 Add `registerPasskeyOptions`, `registerWithPasskey` and `removePassword` to `lib/api.ts`; verify with the mock server in `src/test/server.ts` used by the page tests
- [x] 3.2 Change `RegisterPage`: with passkey support, email and name with "Create account with a passkey" and "Use a password instead"; without support, today's form; after passkey registration sign in without the passkey offer, or show the confirmation notice; a cancelled dialog keeps the values and says no account was created; verify with `RegisterPage.test.tsx` cases for each of these
- [x] 3.3 Show the refusal in `PasskeysSection` when removing the last way in; verify with a case in `account.test.tsx`
- [x] 3.4 Add "Remove password" to `PasswordSection`, asking for the current password, switching to the "Set password" state on success and showing a refusal; verify with cases in `account.test.tsx`

## 4. Documentation and checks

- [x] 4.1 Update the README section on accounts and sign-in to say that an account can be created with a passkey alone and that the password can be removed; verify the text matches the specs
- [x] 4.2 Run backend and frontend tests, lint and `scripts/check-openspec-issues.sh`, and `openspec validate passkey-only-registration --strict`; verify all pass

## Workflow follow-up

- Archive the change with `openspec-archive-change` once implementation is complete.
- Open the pull request with `Closes #57` in its description.
