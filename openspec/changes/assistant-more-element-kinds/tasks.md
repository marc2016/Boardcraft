# Tasks

## 1. Simple kinds

- [ ] 1.1 `ElementSpecs`: defaults per kind as in the app's tools; a test compares them with the frontend's constants
- [ ] 1.2 `create_elements` and `update_elements` for icon, emoji, timer, parking, pad, dotpool, mood, inbox and todo; `summary` gives their fields
- [ ] 1.3 `search_icons`
- [ ] 1.4 `BoardRooms.applyTodo` and the tool `change_todo_list`, with the lock rule of the app

## 2. Mind maps

- [ ] 2.1 Shared cases `shared/layout-cases/mindmap/*.json`, written from the existing tests of `mindmap.ts`, read by a vitest test
- [ ] 2.2 `MindMapLayout` in Java, green on the same cases; estimate of a topic's box from its text
- [ ] 2.3 `create_mind_map` and `add_topics`
- [ ] 2.4 Panel: lay out the maps a request touched at its end, inside its undo step

## 3. Tables

- [ ] 3.1 Shared cases `shared/layout-cases/table/*.json` and `TableCells` in Java
- [ ] 3.2 `create_table`, `sort_into_table`, `change_table`

## 4. Images and videos

- [ ] 4.1 Move `AddressCheck` to `app.boardcraft.web`; `ImageFetch` with the limits of the design and tests against a local server (private address, redirect to a private address, too large, not an image)
- [ ] 4.2 `image` by `url` in `create_elements`; in the panel only addresses from the typed request
- [ ] 4.3 `video` by link through `VideoLinks`, refused when videos are off

## 5. Panel and checks

- [ ] 5.1 Instructions and tool descriptions; schemas stay plain for Gemini (test with `BoardToolCatalog.plain`)
- [ ] 5.2 Step lines for the new kinds in all eight languages; check the panel in German
- [ ] 5.3 Backend tests with the scripted model: one request per new tool, a viewer, a locked list, an address that the person did not type
- [ ] 5.4 MCP tests for the new tools; e2e test of the panel for a mind map with one undo
- [ ] 5.5 `openspec validate assistant-more-element-kinds --strict` and `scripts/check-openspec-issues.sh`
- [ ] 5.6 Before archiving: read "What the assistant may do" in the main spec again and keep what other changes (#340, #343) wrote into it
