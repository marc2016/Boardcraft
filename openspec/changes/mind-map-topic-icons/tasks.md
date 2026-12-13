# Tasks

## 1. Model and server

- [ ] 1.1 Add optional `emoji` and `icon` to `TopicData`, with a helper that reads the mark of a topic
- [ ] 1.2 `ElementCheck.topic`: accept an optional emoji from `EmojiSet` or icon from `IconNames`, refuse both and unknown values; backend tests

## 2. Size and drawing

- [ ] 2.1 `topicSize`: room for the mark before the text; unit tests in `mindmap.test.ts`
- [ ] 2.2 `Topic` in `ElementView.tsx`: draw the emoji or the icon (branch colour) at the first line; same in export, board preview and time machine
- [ ] 2.3 Text editor of a topic starts after the mark
- [ ] 2.4 Accessible name starts with the mark's label

## 3. Setting a mark

- [ ] 3.1 Store action `markTopics(ids, mark | null)` as one undo step with layout
- [ ] 3.2 "Mark" button and popover in `SelectionBar.tsx` with the ten quick markers, "More…" (`PickerFrame` with emoji and icon sources) and "Remove mark"
- [ ] 3.3 New texts in all eight languages; check the bar in German

## 4. Tests and checks

- [ ] 4.1 Unit tests for the store action (undo, several topics, replace emoji by icon)
- [ ] 4.2 e2e: mark a topic from the bar, see it, undo; "More…" picks an emoji; touch size of the buttons ≥ 44 px
- [ ] 4.3 Copy/duplicate keep marks; export shows them
- [ ] 4.4 Run lint, type check, unit, e2e and backend tests; `openspec validate --strict`
