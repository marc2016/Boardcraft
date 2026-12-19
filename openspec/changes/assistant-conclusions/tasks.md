# Tasks

Before stage 1: #347, #338, #341 and #346 are merged.

- [ ] 1 Instructions for the kinds `themes`, `votes`, `next_steps` and the follow-ups `themes_sort`, `votes_mark`, `next_steps_list` in `AssistantRuns`
- [ ] 2 Chips for the three requests; "What do the votes say?" only on boards with dots, reactions or mood meters
- [ ] 3 Follow-up buttons below answers of these kinds; the kind of a turn is kept with the conversation
- [ ] 4 Texts in all eight languages; check in German on a phone-sized screen
- [ ] 5 Tests: backend with the scripted model (each kind adds its paragraph; the to-do list is created from the follow-up; sorting leaves notes in tables, stacks and groups and locked notes alone), e2e (chip, answer, follow-up button, one undo)
- [ ] 6 `openspec validate assistant-conclusions --strict` and `scripts/check-openspec-issues.sh`
