# Tasks

- [ ] 1 `BoardTools.lockElements` and the tool `lock_elements` in `BoardToolCatalog` (write scope, editors)
- [ ] 2 New wording of the lock errors of the other tools; instructions of the assistant
- [ ] 3 Step lines for locking and unlocking in all eight languages
- [ ] 4 Tests: MCP (lock, unlock, already locked, viewer, read-only token), assistant with the scripted model (unlock on request then change; a refused change does not unlock), one undo in the panel brings the lock back
- [ ] 5 `openspec validate assistant-locks --strict` and `scripts/check-openspec-issues.sh`
- [ ] 6 Before archiving: read "What the assistant may do" in the main spec again and keep what other changes (#338, #343) wrote into it
