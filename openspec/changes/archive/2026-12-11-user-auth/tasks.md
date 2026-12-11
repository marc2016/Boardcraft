# Tasks

"The server checks" means `./mvnw verify` in `backend/`. "The web app checks" means `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run test` and `npm run build` in `frontend/`.

## 1. Server: foundation

- [x] 1.1 Add the dependencies (Spring Security, OAuth2 client, WebAuthn, Spring Session JDBC, mail; GreenMail for tests) to `backend/pom.xml`; verify the project compiles
- [x] 1.2 Add the migration `V2__accounts.sql` with `accounts`, `passkeys`, `account_tokens`, `sign_in_failures`, `instance_settings` and the Spring Session tables; verify the migration test sees version 2 applied to an empty database
- [x] 1.3 Add the settings (`BOARDCRAFT_BASE_URL`, OIDC, SMTP, sender address) as validated configuration properties with a failure analyzer; verify tests for: defaults, empty values count as unset, invalid base URL, incomplete OIDC and SMTP without sender each stop the start with a message naming the setting
- [x] 1.4 Configure the security filter chain: public and protected paths, 401 and 403 as JSON, CSRF with cookie and header, sessions in the database with the cookie attributes of the design, client address from forwarding headers; verify tests for: 401 without a session, `/api/info` and the health endpoint public, 403 without the CSRF header, paths outside `/api` still 404

## 2. Server: accounts and sign-in

- [x] 2.1 Implement registration (`POST /api/auth/register`), the first-account rule and `GET /api/session`; verify tests for the scenarios of "Registration with email and password" and "The first account becomes administrator"
- [x] 2.2 Implement password sign-in and sign-out with the single `SignInService`; verify tests for "Sign-in with email and password" and "Signed-in state", including that a session survives a restart of the application context
- [x] 2.3 Implement the limit on failed sign-ins; verify tests for "Protection against guessing passwords" with a clock the test controls
- [x] 2.4 Implement the account endpoints for name, email address and password, ending the other sessions on a password change; verify tests for "Managing the own account" without email delivery

## 3. Server: links and email

- [x] 3.1 Implement tokens (hashed, single use, expiry, newer replaces older) and the mail sender that exists only when configured; verify a test that the database holds no token in plain text
- [x] 3.2 Implement password reset by email and its confirmation, ending all sessions; verify tests for "Password reset" with GreenMail, including the same answer for an unknown address
- [x] 3.3 Implement email confirmation at registration, on sign-in and for a changed address; verify tests for "Email address confirmation when email delivery is configured" and the email scenario of "Managing the own account"

## 4. Server: passkeys and OIDC

- [x] 4.1 Implement the passkey repositories on the `passkeys` table and the endpoints to add, list and remove passkeys; verify tests with a software authenticator for "Adding a passkey" and "Removed passkey"
- [x] 4.2 Implement passkey sign-in; verify tests for "Signing in with a passkey" and "Passkey is not affected" by the limit
- [x] 4.3 Implement the optional OIDC sign-in with the four outcomes of the design, and connecting and disconnecting in the account; verify tests against a provider inside the test for all scenarios of the two OIDC requirements, and that the endpoints do not exist without configuration

## 5. Server: administration

- [x] 5.1 Implement the list of accounts, the reset link and the registration setting, for administrators only; verify tests for all scenarios of the `administration` capability on the API

## 6. Web app: foundation

- [x] 6.1 Extend `src/lib/api.ts` with the request helper (JSON, CSRF header, `ApiError` with code) and the calls of the new endpoints; verify unit tests for the header and the error mapping
- [x] 6.2 Add `AuthProvider`, `RequireAccount` and the route layout (pages before sign-in outside the shell, everything else behind the guard); verify unit tests for: anonymous visitor is led to the sign-in page and back, signed-in visitor of `/sign-in` lands on the start page, server not reachable offers "Try again"
- [x] 6.3 Add the components `Input`, `Label`, `Alert`, `DropdownMenu` and `Dialog` in the style of the existing ones, with Material Design Icons; verify the web app checks pass

## 7. Web app: pages before sign-in

- [x] 7.1 Add `AuthLayout` and the sign-in page (password, passkey, OIDC button, link to register, version); verify unit tests for the scenarios of "Pages before sign-in" and the error messages for wrong credentials, too many attempts and unconfirmed address
- [x] 7.2 Add the registration page and the passkey offer after registration; verify unit tests for success with and without email delivery, address in use, short password
- [x] 7.3 Add the pages for "forgot password", setting a new password and confirming an email address; verify unit tests for each outcome, including the page without email delivery

## 8. Web app: inside the shell

- [x] 8.1 Show the account at the foot of the sidebar with the menu "Sign out", and the "Administration" entry for administrators only; verify unit tests for "Account in the sidebar" and "Navigation entries"
- [x] 8.2 Extend the settings page with "Profile", "Password", "Passkeys" and the OIDC section; verify unit tests for saving each, for the list of passkeys and for the sections that depend on configuration
- [x] 8.3 Add the administration page (accounts, reset link with copy button, registration switch); verify unit tests for the scenarios of the `administration` capability in the web app

## 9. End-to-end and composition

- [x] 9.1 Give the end-to-end fixture a mocked session (signed in by default) and adapt the existing tests; add end-to-end tests for the sign-in page (look, glass, keyboard), the redirect to it and back, and the account menu; verify `npm run test:e2e` passes
- [x] 9.2 Extend `scripts/smoke-test.sh`: without a session the API answers 401, registering through the frontend container signs in, the session cookie works for a protected endpoint, a changing request without the CSRF header is refused, signing out ends the session; verify the script passes against locally built images
- [x] 9.3 Run the whole flow once in a real browser against the running server and web app: register, set up a passkey with a virtual authenticator, sign out, sign in with the passkey, sign in with the password; record the result here
  - Result (2026-12-11, Chromium with a virtual authenticator, server from `./mvnw spring-boot:run`, web app from `npm run dev`): opening `/settings` led to the sign-in page; registering made the first account administrator and offered the passkey; the passkey was created and listed, and the requested page `/settings` was shown; signing out and signing in with the passkey worked; a wrong password was refused with the message, the right one signed in; a reload kept the session; the administration listed the account, generated a reset link and closed registration; in a second browser "Register" was no longer offered, the link set a new password, and that ended the session of the first browser.

## 10. Configuration and documentation

Beyond the tasks below: `deploy/install.sh` asks for the address of the installation and writes `BOARDCRAFT_BASE_URL`; the pictures of the README and the website were retaken with a signed-in person and a picture of the sign-in page was added; the website's roadmap shows accounts as done.

- [x] 10.1 Add the new settings to `compose.yaml`, `deploy/compose.yaml`, `.env.example` and `deploy/.env.example`; verify `docker compose config` accepts both files with and without the optional settings
- [x] 10.2 Describe accounts in the README: the first account becomes administrator, `BOARDCRAFT_BASE_URL`, OIDC with the return address to register at the provider, email delivery, closing registration, the trusted-proxy setting; update the roadmap table
- [x] 10.3 Run the server checks, the web app checks, the end-to-end tests and the smoke test one last time and confirm CI is green on `main`
