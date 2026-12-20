# Tasks

## 1. Model and server

- [ ] 1.1 Add `RankingData`, the element type and `ranking.ts` (layout, ops, combined order); `npm run typecheck` passes
- [ ] 1.2 `ElementCheck.ranking`, `BoardFiles` and MCP types; `ElementCheckTests`
- [ ] 1.3 `RankingChanges`, the `ranking` message, keeping entries and own orders on a put, frozen and locked rules, history without a person for anonymous own orders; socket tests

## 2. Board

- [ ] 2.1 Draw rankings in `ElementView.tsx`, also in pictures, with highlighted places, averages and the snowflake
- [ ] 2.2 Tool "Ranking" with key `R`, placing a ranking
- [ ] 2.3 Editor for title and entries, with undo
- [ ] 2.4 Sorting by dragging an entry, shared and own; the view chip
- [ ] 2.5 Dropping a note onto a ranking
- [ ] 2.6 Settings in the selection bar: own rankings, names, highlighted places, freeze, take back
- [ ] 2.7 Hidden pointer and no shared selection on anonymous own rankings
- [ ] 2.8 Texts in all eight languages

## 3. Checks

- [ ] 3.1 Component tests and an end-to-end test
- [ ] 3.2 Screenshots in English and German for the pull request
