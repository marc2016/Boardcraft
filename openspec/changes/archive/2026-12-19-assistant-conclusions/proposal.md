# Proposal

Issue: #348

## Why

A board after a workshop is raw material: sixty notes, some dots, a few comments. The moderator's real work starts there: which themes are in it, what did the group decide, who has to do what next. The assistant can do this reading, but nothing in the panel leads to it, and its conclusions end as text in the panel instead of something the team can work with.

## What Changes

- **Three more requests to tap** in the panel's suggestions: "Find the themes", "What do the votes say?" and "Derive next steps".
- **From answer to board with one more tap.** Below such an answer the panel offers the fitting next action: after next steps "Create as to-do list", after themes "Sort the notes by theme", after votes "Mark the winners". Each sends a ready follow-up request; the assistant then builds it on the board with its tools, as one undo step.
- **Conclusions are marked as such.** The instructions for these requests: every conclusion names what on the board it rests on (with pointers, #346), keeps apart what people wrote and what the assistant infers, and invents no owners, dates or decisions that the board does not hold.
- **Sorting keeps the notes.** "Sort the notes by theme" moves the existing notes into clusters with a heading each; it does not rewrite, merge or delete notes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: suggestions for conclusions, follow-up actions, how conclusions are worded and built.

## Impact

- Backend: paragraphs of instructions for the kinds `themes`, `votes`, `next_steps` and their follow-ups in `AssistantRuns`.
- Frontend: more chips and the follow-up buttons in `AssistantPanel.tsx`; texts in eight languages.
- Needs #347 (suggestions and `kind`), #338 (to-do lists) and #341 (`count_dots`); #346 for pointers and reactions.
