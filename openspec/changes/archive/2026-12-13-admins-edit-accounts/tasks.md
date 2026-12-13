## 1. Server

- [x] 1.1 `AccountService.edit` (name, email, emailConfirmed) and `disconnectOidcOf` for administrators; verify in `AccountAdministrationTests`.
- [x] 1.2 Endpoints `PATCH /api/admin/accounts/{id}`, `GET`/`DELETE /api/admin/accounts/{id}/passkeys…`, `DELETE /api/admin/accounts/{id}/oidc`, with log actions `edited`, `passkey_removed`, `oidc_disconnected`; verify in `AccountAdministrationTests`.

## 2. Administration page

- [x] 2.1 `EditAccountDialog`: name, email, "Email address confirmed", passkeys with Remove, OIDC with Disconnect; "Edit account…" in the account menu; log texts; verify with `e2e/administration.spec.ts`.

## 3. Check

- [x] 3.1 Backend tests, lint, typecheck, vitest, administration e2e, `scripts/check-openspec-issues.sh`.
