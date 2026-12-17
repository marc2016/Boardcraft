# Tasks

## 1. Model and server

- [ ] 1.1 Add `DotPoolData`, `DotData`, their element types and `dots.ts` (sizes, columns, hit areas, makers); `npm run typecheck` passes
- [ ] 1.2 `ElementCheck.dotpool` and `ElementCheck.dot`, `BoardFiles` and MCP types; `ElementCheckTests` for good and bad pools and dots
- [ ] 1.3 Hidden pointer message and history without a person for anonymous dots in `BoardRooms`; socket tests

## 2. Board

- [ ] 2.1 Draw pools and dots in `ElementView.tsx`, also in exported pictures
- [ ] 2.2 Tool "Dot pool" with key `D`, placing a pool
- [ ] 2.3 Pulling a dot by a drag on a column, Enter and "Take a dot"
- [ ] 2.4 Colour and name settings in the selection bar
- [ ] 2.5 Hide the pointer while pulling an anonymous dot; anonymous dots out of the shared selection
- [ ] 2.6 Texts in all eight languages

## 3. Checks

- [ ] 3.1 Component tests for placing, pulling, settings, viewers, undo and the hidden pointer; unit tests for `dots.ts`
- [ ] 3.2 Screenshots in English and German for the pull request
