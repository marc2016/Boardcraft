## Why

Issue: #51

An owner who adds someone to a board has to know the exact email address of their
account. People usually remember a name, or part of an address, and typing the whole
address is slow and error-prone.

## What Changes

- New endpoint `GET /api/boards/{id}/member-candidates?query=…` for the owner: up to 8
  enabled accounts whose name or address contains the query (at least 3 characters),
  prefix matches first, the owner left out, each with a flag whether they are a member
  already.
- The "Add a person" field becomes a combobox: after a short pause in typing it lists
  the matches with name and address; choosing one fills in the address. People already
  on the board are shown as "Already a member" and cannot be chosen. Arrow keys, Enter
  and Escape work as in other comboboxes. Typing a full address and pressing Add still
  works as before.

## Capabilities

### New Capabilities

### Modified Capabilities

- `board-sharing`: suggestions of registered people while adding members.

## Impact

- Backend: `BoardMembers.candidates`, `BoardController`.
- Frontend: `AddMemberForm` in `BoardSettingsDialog.tsx`, `useMemberCandidates`, `api.ts`.
- No migration.
