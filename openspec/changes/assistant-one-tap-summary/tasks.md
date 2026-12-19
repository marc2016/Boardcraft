# Tasks

- [ ] 1 Request field `kind` on the endpoint and the paragraph of instructions per kind in `AssistantRuns`; unknown kinds are refused
- [ ] 2 Suggestion chips in the panel (with and without selection, hidden while running, sideways scrolling on phones)
- [ ] 3 `assistantText.tsx`: the renderer with unit tests (streaming halves, nested lists, characters that are not formatting)
- [ ] 4 "Copy" and "Put on the board" below finished answers; plain-text form of an answer; placement in free space; cut at 10,000 characters
- [ ] 5 Texts in all eight languages; check in German on a phone-sized screen
- [ ] 6 Tests: backend (kind adds its paragraph, the visible text stays), e2e (tap a suggestion with a mocked stream, put the answer on the board, undo removes it)
- [ ] 7 `openspec validate assistant-one-tap-summary --strict` and `scripts/check-openspec-issues.sh`
