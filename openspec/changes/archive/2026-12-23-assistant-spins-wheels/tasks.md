# Tasks

- [x] 1 `BoardRooms.command`: the `wheel` message, with the wheel's data in the outcome
- [x] 2 `WorkshopTools.spinWheel` and the tool `spin_wheel`; `once` on wheels
- [x] 3 Step names `wheel_spun` and `wheel_reset`, texts in all eight languages; the assistant's instructions
- [x] 4 Tests: a spin picks an entry seen by the board's tab and read back, a second spin while turning is refused, starting over, a note does not spin, a read-only token is refused
- [x] 5 `openspec validate assistant-spins-wheels --strict` and `scripts/check-openspec-issues.sh`
