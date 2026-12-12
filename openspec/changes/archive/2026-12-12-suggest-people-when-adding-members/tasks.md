## 1. Backend

- [x] 1.1 `BoardMembers.candidates`: owner only, enabled accounts, owner left out, ≥3 characters, at most 8, prefix matches first, member flag
- [x] 1.2 `GET /api/boards/{id}/member-candidates`
- [x] 1.3 Integration test in `SharingTests`

## 2. Frontend

- [x] 2.1 `fetchMemberCandidates` and `useMemberCandidates` (pause, abort, keep last answer)
- [x] 2.2 Combobox in `AddMemberForm` with listbox, arrow keys, Enter, Escape, members marked
- [x] 2.3 Test in `BoardSettingsDialog.test.tsx`
