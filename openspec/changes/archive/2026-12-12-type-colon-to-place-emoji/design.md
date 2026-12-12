# Design

## Context

`useBoardKeys` (`keys.ts`) handles the board's keys and leaves those typed into fields alone. The picker (`GlyphPicker.tsx`, `PickerFrame`) opens when the tool `icon` is chosen and focuses its search field. `searchEmoji` already ranks a shortcode query such as `:+1` first. `placeEmoji` puts `store.emojiChosen` on the board, and `afterPlacing` selects it and puts the tool down.

## Decisions

- **The store carries the opening search.** `BoardStore.searchEmojiFor(query)` sets the tab to emoji, keeps `glyphSearch = { query }` and chooses the tool `icon`; `setTool` clears it when another tool is chosen. `PickerFrame` takes `initialQuery` and starts its search with it. A field in the store, not an event, because the picker is loaded lazily and mounts after the key.
- **`:` is matched by `event.key`,** not by the physical key, so that it works on every keyboard layout (Shift+. on German, Shift+; on US).
- **The pointer is remembered in board units** (`store.lastPointer`, set in the board's pointer move without a notify, and kept when the pointer leaves the board, so that the picker under it does not lose it). Without one, the middle of the window (`viewCenter`) is used, as for pasted images.
- **Placing on choose.** While `glyphSearch` is set, `GlyphPicker` passes a `onChosen` to the frame: after the source chose the emoji, it is placed at once with `placeEmoji(…, 'board')`, which selects it and returns to the select tool, and the focus goes to the board. Without the colon the picker behaves as before (choose, then click).
- **Icons are left out.** The colon always opens the emoji tab; icons have no shortcodes.

- **Letters before the picker is there.** The picker is loaded on its own the first time; letters typed quickly after the colon would otherwise reach the board's tool keys (`t` for text). While `glyphSearch` is set and the focus is not in a field, `useBoardKeys` adds single characters to `glyphSearch.query` (`typeIntoEmojiSearch`), and `PickerFrame` takes a changed `initialQuery` over and focuses its field.
- **A new colon is a new search.** `glyphSearch.id` counts up and keys the frame, so that a colon typed while the picker is open already starts afresh.
- **The board's description for screen readers** names the colon.

## Risks

- A colon typed while the board has the focus by accident opens the picker. Escape closes it again, and nothing is placed without Enter or a click.
