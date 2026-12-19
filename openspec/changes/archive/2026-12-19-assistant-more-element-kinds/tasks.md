# Tasks

## 1. Simple kinds

- [x] 1.1 `ElementSpecs`: defaults per kind as in the app's tools
- [x] 1.2 `create_elements` and `update_elements` for icon, emoji, timer, parking, pad, dotpool, mood, inbox and todo; `summary` gives their fields
- [x] 1.3 `search_icons`
- [x] 1.4 `BoardRooms.applyTodo` and the tool `change_todo_list`, with the lock rule of the app

## 2. Mind maps

- [x] 2.1 Shared cases `backend/src/test/resources/layout-cases/mindmap/*.json`, written from the existing tests of `mindmap.ts`, read by a vitest test
- [x] 2.2 `MindMapLayout` in Java, green on the same cases; estimate of a topic's box from its text
- [x] 2.3 `create_mind_map` and `add_topics`
- [x] 2.4 Panel: lay out the maps a request touched at its end, inside its undo step

## 3. Tables

- [x] 3.1 Shared cases `backend/src/test/resources/layout-cases/table/*.json` and `TableCells` in Java
- [x] 3.2 `create_table`, `sort_into_table`, `change_table`

## 4. Images and videos

- [x] 4.1 `ImageFetch` with the limits of the design on the existing `AddressCheck`; tests for the refused addresses, and against a local server for a redirect and a page that is no image
- [x] 4.2 `image` by `url` in `create_elements`; in the panel only addresses from the typed request
- [x] 4.3 `video` by link through `VideoLinks`

## 5. Panel and checks

- [x] 5.1 Instructions and tool descriptions; schemas stay plain for Gemini (test with `BoardToolCatalog.plain`)
- [x] 5.2 Step lines for the new kinds in all eight languages; check the panel in German
- [x] 5.3 Backend tests with the scripted model: one request per new tool, a viewer, a locked list, an address that the person did not type
- [x] 5.4 MCP tests for the new tools; store test for a mind map that the tab lays out inside the request's one undo step
- [x] 5.5 `openspec validate assistant-more-element-kinds --strict` and `scripts/check-openspec-issues.sh`
- [x] 5.6 Before archiving: read "What the assistant may do" in the main spec again and keep what other changes (#340, #343) wrote into it
