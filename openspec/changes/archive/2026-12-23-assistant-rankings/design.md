# Design

## Shape of a new ranking

The data is that of `newRankingData` in `ranking.ts`: width 300, colour blue, `top` 3, `ranks` empty. Entries get new ids; texts are put on one line and cut at 200 characters, the title at 80. More than 50 entries are refused rather than cut, so that the model knows the ranking is not complete.

A ranking has no stored height (it follows from its entries, as a to-do list's); for placing it in free space the server takes 54 plus 38 per entry, close to the layout of `rankingLayout` for one-line entries.

## Changing

Only the settings are changeable. The board keeps a ranking's stored entries and orders when the ranking is stored as a whole (`BoardRooms`), so `update_elements` cannot change them anyway; reordering by the assistant would need its own tool on the ranking messages and is left for a follow-up.
