# Design

## Context

See proposal.md for the motivation. The server part is a Spring Boot 4.1 application (Java 25, Spring Security 7.1 available through the Boot BOM) with one public endpoint, `GET /api/info`, and no notion of a user. The web app is a React single-page app delivered by the frontend container, which forwards `/api` and `/ws` to the server, so both share one origin. The end-to-end tests of the web app run against a mocked API; the server has integration tests against a real PostgreSQL.

Constraints:

- Everything the browser talks to must live under `/api`, because that is all the frontend container forwards. Spring Security's built-in passkey endpoints (`/webauthn/…`, `/login/webauthn`) and OIDC endpoints (`/oauth2/…`, `/login/oauth2/…`) do not.
- OIDC and email delivery are optional. An instance with neither must work completely.
- The owner decided: registration is open and can be closed by an administrator; email addresses are confirmed when email delivery is configured; an OIDC identity is never linked to an existing account automatically.

## Goals / Non-Goals

**Goals**

- One kind of signed-in state for all three ways to sign in, usable later by boards and the WebSocket.
- Sessions survive a restart or an update of the server container.
- Every optional part is switched on by configuration alone and reported to the web app, which shows or hides the matching controls.

**Non-Goals**

- Disabling or deleting accounts, granting or revoking the administrator role, more than one OIDC provider, two-factor sign-in with one-time codes.
- Looking up passwords in breach databases. A self-hosted instance does not call third parties on its own.
- Profile pictures. The avatar shows initials.
- A full-stack browser test suite. The API is covered by the server's integration tests, the pages by the existing mocked end-to-end tests.

## Decisions

### Spring Security guards the API; the sign-in endpoints are our own controllers

Spring Security provides the filter chain: authorization rules, CSRF protection, the session-backed security context and the OIDC redirect dance. Password and passkey sign-in are ordinary JSON controllers under `/api/auth/` that check the credentials and then call one `SignInService`, instead of `formLogin()` and `webAuthn()`.

- The built-in passkey filters have fixed paths outside `/api`. Their work is done by `Webauthn4JRelyingPartyOperations`, which Spring Security exposes as a plain class; the controllers call it directly and (de)serialize with Spring Security's `WebauthnJacksonModule`.
- Own controllers return JSON errors with a `code` the web app can react to (`invalid_credentials`, `email_unconfirmed`, `too_many_attempts`, …) and make the limit on failed attempts a plain method call.

*Alternative considered*: forwarding the built-in paths in the frontend container. Rejected: it spreads the API over five path prefixes that every reverse proxy rule and every future check would have to know.

### One authentication type for every way to sign in

`SignInService.signIn(account)` creates an `AccountAuthentication` whose principal is an `AccountPrincipal(id, admin)` and whose name is the account's UUID, rotates the session ID and stores the security context in the session. Password, passkey and OIDC all end there. The rest of the code asks for the current account ID and loads what it needs from the database, so a changed name or email address is never stale in the session.

The OIDC filter is configured not to store its own `OAuth2AuthenticationToken`; its success handler looks up or creates the account and calls `SignInService` like the others.

### Sessions in PostgreSQL

Spring Session JDBC keeps sessions in the database (tables created by a Flyway migration, not by Spring Session). A restart or an update of the server container does not sign anyone out, and all sessions of an account can be ended by its principal name, which password reset and password change need. The cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` when the public address is `https`. Sessions end after 30 days without use.

*Alternative considered*: in-memory sessions. Rejected: every update of the instance would sign everyone out, and ending the sessions of one account would need its own bookkeeping.

### CSRF: cookie-to-header token

`csrf().spa()` of Spring Security: the server sets a readable cookie `XSRF-TOKEN`, the web app repeats it in the header `X-XSRF-TOKEN` on every changing request. `GET /api/session`, which the web app calls first, makes sure the cookie exists. Sign-in and registration are covered as well, which prevents signing a victim into an attacker's account.

### The public address is a setting: `BOARDCRAFT_BASE_URL`

Reset and confirmation links, the passkey relying party (ID = host, allowed origin = the address) and the OIDC return address are derived from `BOARDCRAFT_BASE_URL` (default `http://localhost:8080`, the local Compose setup). They are not derived from the request: a forged `Host` header would otherwise put an attacker's address into a reset email. The `Secure` flag of the cookies follows its scheme. An address that is not `http(s)://host[:port]` stops the start with a message that names the setting.

`./mvnw spring-boot:run` activates a `dev` profile that sets the address to `http://localhost:5173`, the Vite dev server, so that passkeys work during development.

### Client address: Tomcat's forwarding support with its default trust

`server.forward-headers-strategy=native`. Tomcat then takes the client address from `X-Forwarded-For`, but only walks through senders in private networks (its default list), which covers the frontend container and a reverse proxy on the same host or network. Operators with a proxy on a public address set `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES`. The address is used only for the per-address limit on failed sign-ins; nothing security-relevant is derived from the forwarded scheme or host.

Known limit: a client inside a trusted private network can forge `X-Forwarded-For` and so evade the per-address limit. The per-account limit does not depend on the address.

### Limit on failed password sign-ins in the database

A table `sign_in_failures(subject, occurred_at)` records each failed attempt twice: under the lower-cased email address and under the client address. Before checking a password the service counts the rows of the last 15 minutes: 5 for the address of the account or 20 for the client address refuse the attempt with status 429 and the number of seconds to wait. A successful sign-in removes the rows of that email address. Rows older than a day are deleted on write. Attempts for unknown addresses are recorded the same way, so the answer does not reveal whether an account exists; a dummy hash is checked for them to keep the timing alike.

Trade-off: someone can block password sign-in for another person's address for 15 minutes at a time. Passkeys, OIDC and reset links are not affected.

### Passwords: BCrypt through the delegating encoder

`PasswordEncoderFactories.createDelegatingPasswordEncoder()`: BCrypt today, with the `{id}` prefix that lets a later version move to another algorithm and re-hash on sign-in. Argon2 would need Bouncy Castle as an additional dependency. Passwords have 10 to 72 characters and at most 72 bytes in UTF-8, the limit of BCrypt, which is enforced with a message instead of truncating silently.

### Links: random token, stored as a hash

Reset and confirmation links carry a 256-bit random token; the table `account_tokens` stores its SHA-256, the purpose (`PASSWORD_RESET`, `EMAIL_CONFIRMATION`), the account, an optional new email address, the expiry and the time it was used. A new link of the same purpose for the same account invalidates the older ones. Validity: 1 hour for a reset link sent by email, 24 hours for one generated by an administrator and for confirmation links.

### Email confirmation only when email delivery is configured

`accounts.email_confirmed_at` is set at registration when no SMTP host is configured, by the provider's sign-in for accounts created through OIDC, and otherwise by the confirmation link. Sign-in with password or passkey is refused for an account without it. Switching email delivery on later does not lock anyone out: only accounts created while it was on are unconfirmed. Switching it off while accounts are unconfirmed would lock those out, so sign-in checks the flag only while email delivery is configured.

A changed email address is stored in the confirmation token, not in the account, and replaces the address when the link is opened.

### OIDC: one optional provider, discovered lazily

Settings: `BOARDCRAFT_OIDC_ISSUER`, `BOARDCRAFT_OIDC_CLIENT_ID`, `BOARDCRAFT_OIDC_CLIENT_SECRET` and `BOARDCRAFT_OIDC_NAME` (label of the button, default "Single sign-on"). All three of the first must be set or none; otherwise the start fails with a message. The client registration is built on first use (`SupplierClientRegistrationRepository`), so a provider that is down does not keep Boardcraft from starting. Without the settings, the OIDC filters are not part of the filter chain at all.

Paths: `GET /api/auth/oidc/authorize/oidc` starts the sign-in, the provider returns to `{base URL}/api/auth/oidc/callback`. Scopes `openid profile email`. The account is identified by the `sub` claim in `accounts.oidc_subject`, never by the email address.

On return:

1. A linking request is pending in the session (the signed-in person pressed "Connect" in the settings, which stored the account ID in the session): the subject is stored with that account, unless another account has it. Back to `/settings` with a result code.
2. An account with this subject exists: sign in.
3. An account with the reported email address exists: refuse, back to `/sign-in?error=oidc_account_exists`.
4. Otherwise create the account (confirmed address, no password) and sign in. Registration being closed does not matter here.

### Passkeys

Relying party ID is the host of the public address, the only allowed origin is the address itself. Options are kept in the HTTP session between the two steps of a ceremony. Passkeys are created as discoverable credentials (`residentKey: required`, user verification preferred), so signing in needs no email address. The user handle is the account's UUID.

`UserCredentialRepository` and `PublicKeyCredentialUserEntityRepository` are implemented on our own tables (`passkeys` with a foreign key to `accounts`), not with Spring Security's JDBC classes: those identify users by a name in a table of their own, which would lose the passkeys when an email address changes.

The web app uses the browser's `PublicKeyCredential.parseCreationOptionsFromJSON`, `parseRequestOptionsFromJSON` and `toJSON`. Browsers without them are treated as not supporting passkeys.

### API

All under `/api`, JSON. Errors are `{ "code": "...", "message": "..." }` with a matching status.

| Endpoint | Access | Purpose |
|---|---|---|
| `GET /info` | public | version (unchanged) |
| `GET /session` | public | the signed-in account or `null`, and what is available: registration open, OIDC name, email delivery |
| `POST /auth/register` | public | create an account; signs in, or sends the confirmation message |
| `POST /auth/sign-in`, `POST /auth/sign-out` | public | password sign-in, sign-out |
| `POST /auth/passkey/options`, `POST /auth/passkey/sign-in` | public | passkey sign-in |
| `POST /auth/email-confirmation/request`, `…/confirm` | public | send the confirmation message again, confirm |
| `POST /auth/password-reset/request`, `…/confirm` | public | request a link, set the new password |
| `GET /auth/oidc/authorize/oidc`, `GET /auth/oidc/callback` | public | OIDC sign-in (only when configured) |
| `PATCH /account`, `POST /account/email`, `POST /account/password` | signed in | profile, email address, password |
| `GET /account/passkeys`, `POST /account/passkeys/options`, `POST /account/passkeys`, `DELETE /account/passkeys/{id}` | signed in | manage passkeys |
| `POST /account/oidc/link`, `DELETE /account/oidc` | signed in | connect, disconnect the provider |
| `GET /admin/accounts`, `POST /admin/accounts/{id}/password-reset-link`, `PUT /admin/settings` | administrator | administration |

Everything else under `/api` requires a signed-in user, so an unknown path answers 401 to an anonymous client and 404 to a signed-in one. Paths outside `/api` keep answering 404 and the health endpoint stays public.

### Database

One migration `V2__accounts.sql`: `accounts` (UUID key, email with a unique index on `lower(email)`, display name, password hash, administrator flag, OIDC subject with a unique index, confirmation time, creation time, last sign-in), `passkeys`, `account_tokens`, `sign_in_failures`, `instance_settings` (key and value, holds `registration_open`) and the two Spring Session tables. Access through `JdbcClient`; no ORM is introduced.

The first account becomes administrator inside the transaction that inserts it, guarded by an advisory lock, so two simultaneous first registrations cannot both win.

### Email

`spring-boot-starter-mail`, configured by `BOARDCRAFT_SMTP_HOST`, `_PORT` (default 587), `_USERNAME`, `_PASSWORD`, `_SECURITY` (`starttls` default, `tls`, `none`) and `BOARDCRAFT_MAIL_FROM`. The mail sender exists only when a host is set; a host without a sender address stops the start. Messages are plain text. A message that cannot be sent is logged and does not fail the request that caused it, so the answer does not reveal whether an address has an account.

### Web app

- `AuthProvider` loads `GET /api/session` once, before any page is shown, and offers the account, what is available, and `refresh()`. While it loads, a neutral loading state is shown; if the server cannot be reached, a card with "Server not reachable" and "Try again".
- Routes: `/sign-in`, `/register`, `/forgot-password`, `/reset-password`, `/confirm-email` in an `AuthLayout` (backdrop, logo, floating card); everything else inside the shell behind `RequireAccount`, which sends anonymous visitors to `/sign-in` and remembers the address. `/passkey-setup` is the offer after registration. `/admin` renders the "Page not found" page for users who are not administrators.
- `lib/api.ts` gains one `request()` helper that sends JSON, adds the CSRF header from the cookie, turns error answers into an `ApiError` with the `code`, and reports a 401 from a non-public endpoint to the `AuthProvider`.
- New shadcn/ui-style components, written by hand as before: `Input`, `Label`, `Alert`, `DropdownMenu`, `Dialog`. Icons from Material Design Icons.
- The settings page keeps "Appearance" and gains "Profile", "Password", "Passkeys" and, when configured, the OIDC section.

### Tests

- **Server**: integration tests per area against PostgreSQL (Testcontainers), talking HTTP to the running application with a small client that keeps cookies and the CSRF token. Email with GreenMail in the test JVM. OIDC against a minimal provider inside the test (discovery, authorization, token and key endpoints, tokens signed with Nimbus, which is already on the classpath). Passkeys with a software authenticator in the test (ES256, attestation "none").
- **Web app**: unit tests for the provider, the guard and the forms; the end-to-end fixture gains a mocked `/api/session` with a signed-in account by default, so the existing tests of the shell keep their meaning, and new end-to-end tests cover the pages before sign-in.
- **Composition**: the smoke test registers, signs in and signs out through the frontend container, which proves cookies, CSRF and forwarding together.

### Configuration and documentation

`deploy/.env.example`, `deploy/compose.yaml`, the development `compose.yaml` and the README gain the new settings. `BOARDCRAFT_BASE_URL` is described as the one setting to change for a real deployment.

## Risks / Trade-offs

- **Own sign-in controllers instead of Spring Security's filters** → more code that is ours to keep correct. Mitigated by keeping them thin over Spring Security's building blocks (password encoder, relying-party operations, session handling) and by integration tests for every refusal.
- **Open registration by default** on an instance reachable from the internet lets anyone create an account → the administrator can close it; the README says so next to `BOARDCRAFT_BASE_URL`.
- **No way to disable an account yet** → out of scope here; an administrator can only reset a password.
- **A wrong `BOARDCRAFT_BASE_URL`** breaks passkeys and links while password sign-in keeps working → the README and `.env.example` name the symptom.
- **Sessions in the database** add a query per request → acceptable at this size; the session table is indexed by its key.

## Migration Plan

The migration only adds tables. An existing instance has no accounts, so after the update the first person to register becomes administrator; the README tells operators to do that right after updating. Rolling back means running the previous images; the new tables are ignored by them.

## Open Questions

None that block the implementation. "Where the version display goes" stays as it is until `boards-and-sharing` replaces the start page.
