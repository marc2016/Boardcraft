# Tasks

## 1. Server

- [x] 1.1 `AccountRepository.countActiveAdmins(excluding)`; `AccountService.deleteOwn(accountId)` ending all sessions.
- [x] 1.2 `AccountRemoval.ownDeletion(accountId)` and `deleteOwn(accountId, email)`: confirmation, last administrator, hand over or delete boards, `BoardChanged` for every board the person was on.
- [x] 1.3 `GET /api/account/deletion` and `POST /api/account/delete` in `AccountController`.
- [x] 1.4 Integration tests: deleting signs out, hand-over order, boards of one's own and in the trash deleted, wrong confirmation, last administrator, drawn elements stay.

## 2. Web app

- [x] 2.1 `fetchOwnDeletion`, `deleteOwnAccount` in `lib/api.ts`.
- [x] 2.2 `DeleteAccountSection` with its dialog on the settings page; after deleting go to the sign-in page with a notice.
- [x] 2.3 e2e in `settings.spec.ts` with the mocked server.
