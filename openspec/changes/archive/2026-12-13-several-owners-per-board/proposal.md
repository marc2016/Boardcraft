# Several owners for one board

Issue: #263

## Why

A board has exactly one owner today. The owner can only hand the board over and then becomes an editor. Teams who run a board together want several people to manage it: add and remove people, share links, let guests in and clean up, without one person being the bottleneck.

## What Changes

- A board can have several owners. Owners are equal: each may do everything the single owner could do so far.
- "Make owner" in the board settings makes the member an additional owner; the owner who chooses it stays owner. The question before it says that the person can then manage the board, remove people (owners too) and delete it.
- An owner can take the owner role away from another owner (back to editor or viewer) and remove another owner. An owner can leave a board that has another owner. A board always keeps at least one owner.
- A board in the trash is in the trash of every owner; each of them can restore it or delete it for good.
- Deleting an account leaves co-owned boards to the remaining owners, both when a person deletes the own account and when an administrator deletes it.
- The board API keeps its `owner` field: for an owner it is the caller, for everybody else the owner who has been owner longest.
- **BREAKING (API)**: `PUT /api/boards/{id}/owner` no longer turns the caller into an editor.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-sharing`: several owners, making and unmaking owners, leaving as an owner, the settings dialog.
- `user-accounts`: deleting the own account with co-owned boards.
- `administration`: deleting an account with co-owned boards.

## Impact

- Database: the unique index that allowed one owner per board is dropped (migration V28).
- Backend: `BoardMembers` (make owner, change role, remove), `BoardAccess` (one owner named per board), `Boards` (filing a board through a shared folder), `AccountRemoval`.
- Web app: `BoardSettingsDialog` and the texts of the question in all eight languages.
