# Tasks

## 1. Server: disabled accounts

- [x] 1.1 Migration `V5__disabled_accounts.sql`, `Account.disabledAt`, repository methods for disabling, the administrator role and deleting. Verify that `DatabaseMigrationTests` passes.
- [x] 1.2 `AccountSecurityContextRepository` treats a disabled account as not signed in, and `SignInService` refuses it with `account_disabled`. Verify with `AdministrationTests`: password (right and wrong), passkey, OIDC, an existing session, a reset link.

## 2. Server: administration

- [x] 2.1 `PUT /api/admin/accounts/{id}/disabled` and `PUT /api/admin/accounts/{id}/admin`, refused for the own account; `disabled` and `ownedBoards` in the rows. Verify with `AdministrationTests`.
- [x] 2.2 `DELETE /api/admin/accounts/{id}?boards=transfer|delete` in one transaction with the events for open boards. Verify with `AdministrationTests`: no boards, transfer (administrator member or not, trash), delete, missing choice, own account, membership of other boards with elements staying.
- [x] 2.3 Open boards. Verify with `WhiteboardTests`: disabling closes the person's live connection, deleting with `delete` closes the board for the others, deleting with `transfer` keeps it open for them.

## 3. Server: transferring a board

- [x] 3.1 `PUT /api/boards/{id}/owner`. Verify with `SharingTests`: transfer, not the owner, not a member, disabled target, the role in an open live connection. `./mvnw verify` passes.

## 4. Web app

- [x] 4.1 `lib/api.ts` and the administration page: menu per row, badges, delete dialog with the choice. Verify with `AdminPage.test.tsx`.
- [x] 4.2 Board settings dialog: "Make owner" with confirmation. Verify with `BoardSettingsDialog.test.tsx`.
- [x] 4.3 Sign-in page: the message for `account_disabled`. Verify with `SignInPage.test.tsx`.
- [x] 4.4 End-to-end tests with the mocked API for the administration actions and the transfer; contrast of the new menu and dialog in both looks. `npm run lint`, `npm run format:check`, `npm test` and `npm run e2e` pass.

## 5. Finish

- [x] 5.1 Smoke test with built images: disable, sign-in refused, enable, delete with transfer.
- [x] 5.2 README: describe the administration, tick the three items of the to-do list.
