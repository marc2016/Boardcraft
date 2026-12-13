# Read the styles of Miro items

Issue: #234

## Why

Miro's list of board items carries no `style` (its generic item has only data, position, geometry and parent, as the `GenericItem` model of Miro's own API client `@mirohq/miro-api` shows). The import from Miro (#62) took colours, fill and font size from `style`, so every imported note came out yellow, every shape white and all text small and black.

## What Changes

- For sticky notes, shapes and text whose list entry has no style, the import asks the item's own endpoint (`/sticky_notes/<id>`, `/shapes/<id>`, `/texts/<id>`), which returns it. Items Miro no longer has keep the default look.
- The test's fake Miro answers like the real one: the list of items without styles, the single items with them.

## Capabilities

### Modified Capabilities

- `miro-import`: colours and sizes come from each item's own style.

## Impact

- Backend `MiroApi.item` and `MiroImports`; one more call to Miro per note, shape and text, within Miro's rate limits (the import waits on 429 as before).
