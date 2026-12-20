# Proposal

Issue: #391

## Why

Teams often need to agree on an order: which topic comes first, which feature matters most. Dot voting (#314) gives counts, but not an order the team built together. Today people line notes up by hand, and two people moving notes at once push each other's notes around. A ranking element gives the team one numbered list to sort together, or lets everybody sort on their own and shows the combined order.

## What Changes

- **New element "Ranking".** A new tool in the toolbar (key `R`) places a ranking: a card with a title and a numbered list of entries, places 1, 2, 3 and so on. A new ranking has three empty entries, ready to write.
- **Writing entries.** A double click (or Enter) opens the ranking for writing, like a to-do list: Enter adds an entry, Backspace on an empty one removes it. A sticky note dropped onto a ranking becomes an entry with its text and colour.
- **Sorting together.** Everybody who can edit drags entries up and down with a press on the entry; the press does not select the ranking. Each move goes to the server as the move of one entry, which the server makes to the list as it is stored, so moves of different entries by different people at the same time all take effect.
- **Own rankings (optional).** In the settings, "Everyone sorts on their own" lets each person sort their own copy. The ranking then shows, by choice of each viewer, their own order or the result: the combined order by average place, with the average and the number of rankings. Own rankings are anonymous or named, like dot pools; on an anonymous one, the pointer is hidden on and around it, it is never shown as selected by someone, and the history names nobody for a change of an own order.
- **Result.** The top places (three by default, from none to ten) are highlighted. The order can be frozen: then nobody sorts, writes or adds entries until it is thawed.
- **Everywhere the board is drawn.** Rankings show in the board picture, in PNG and PDF export, in the minimap and the time machine, and the server checks them with limits on entries, text length and own rankings.

## Capabilities

### New Capabilities

- `ranking-elements`: rankings: placing one, writing entries, dropping notes in, sorting together, own rankings with the combined result, named or anonymous, highlighted top places, freezing, settings, and how the server keeps changes apart.

### Modified Capabilities

None. The toolbar entry and its key are part of the new capability.

## Impact

- Frontend `frontend/src/whiteboard/`: element type `ranking` in `model.ts`; a new module `ranking.ts` (layout, ops, combined order); drawing in `ElementView.tsx`; the sorting gesture and the note drop in `Canvas.tsx`; an editor like the to-do editor; settings in the selection bar; the toolbar entry; a `ranking` message in `sync.ts` and the store, with undo for changes of entries; anonymous own rankings out of the shared selection and with a hidden pointer; texts in all eight languages.
- Backend: `ElementCheck` learns `ranking`; `BoardFiles` and the MCP tools know the type; the board socket gets a `ranking` message, applied by a new `RankingChanges`, keeps the entries and own orders of a ranking when it is stored again as a whole, and records own orders of anonymous rankings without a person. Own orders reuse the voter keys of mood meters. No migration.
- Tests: `ElementCheckTests`, socket tests, component tests and an end-to-end test.
