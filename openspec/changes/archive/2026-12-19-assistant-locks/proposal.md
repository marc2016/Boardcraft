# Proposal

Issue: #340

## Why

Locks keep elements from being changed by accident (#28, enforced by the server since #197). The assistant respects them but cannot set or lift them: "lock the agenda so nobody moves it" fails, and so does "unlock the title and make it blue", although the person who asks may do both with one tap in the app.

## What Changes

- A new tool `lock_elements {ids, locked}` locks and unlocks up to 200 elements in one step, for editors and owners, in the panel and over MCP. It changes nothing but the lock.
- **The assistant may unlock, but only when the person asks for it.** Its instructions say: unlock when the request says so; when a change meets a locked element, do not unlock it to get through, but say that it is locked and offer to unlock. The other tools keep refusing locked elements, so a change of a locked element always takes a visible step of its own first.
- The panel shows locking and unlocking as their own step lines ("2 elements unlocked"), and both are part of the request's undo step.
- Viewers get no lock tool, as they have no lock button.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: locking and unlocking on request.
- `mcp-server`: the requirement "Locked elements stay locked" now allows the lock tool.

## Impact

- Backend: `BoardTools.lockElements`, one entry in `BoardToolCatalog`. `LockCheck` already takes an unlock that changes nothing else, and locking is an ordinary put.
- Frontend: two step texts in eight languages. The undo step of a request already holds any change of an element, the lock included.
- No migration.
