## 1. Model and logic

- [x] 1.1 `stacked` flag on note data; server keeps it on grouped notes only
- [x] 1.2 `stacks.ts`: stack places, stack the selection, settle stacks after a move, spread, take the top note
- [x] 1.3 Groups leave stacked notes out of Group/Ungroup

## 2. Board

- [x] 2.1 Notes below the top drawn as edges; count badge on the top note
- [x] 2.2 Drop on a note stacks; pulled-off notes leave their stack
- [x] 2.3 Selection bar: Stack, Spread out; menu: Stack, Take top note, Spread into a row/grid

## 3. Tests

- [x] 3.1 Unit tests for stacks; ElementCheck test for the flag
- [x] 3.2 e2e: drop to stack, move, spread, undo; stack from the bar and pull the top note off
