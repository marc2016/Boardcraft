## 1. Backend

- [x] 1.1 `BoardMembers.join` with the invite-link rule; `InviteLinks.accept` uses it
- [x] 1.2 `GuestLinks.joinWithAccount` and `memberRole`
- [x] 1.3 `GET /api/guest/boards/{token}` adds `account`; `POST …/join-account` needs a session
- [x] 1.4 Integration tests: join, raise but never lower, owner stays owner, switch/expiry/revoke refuse, membership stays after revoke

## 2. Frontend

- [x] 2.1 Choice on the guest page for signed-in people, then the board or the name field
- [x] 2.2 Texts in all eight languages
- [x] 2.3 Page tests: choice, join with account, join as guest after all, link gone
