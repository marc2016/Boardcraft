# Proposal

Issue: #347

## Why

After a workshop the first thing a moderator wants is "what came out of this?". The assistant can write that, but only after the request is typed, which on a phone is the hard part, and the answer then sits in a narrow panel as one block of text that is gone with the conversation.

## What Changes

- **Ready requests to tap.** The panel shows a row of suggestions above the text field: "Summarise the results" and "What is still open?", and with elements selected "Summarise the selection". A tap sends the request in the person's language. Typing stays possible as before.
- **Answers that read well.** The panel renders simple formatting in answers: headings, lists, bold and italic. Everything else stays text.
- **Keeping an answer.** Below each finished answer are two buttons: "Copy" puts the answer on the clipboard as text, and "Put on the board" places it as a text element in free space next to what the person sees, as one undo step, without asking the model again.
- **A summary with a shape.** The request behind "Summarise the results" asks for: what the board is about in one sentence, the results with their weight (votes, reactions, dots where there are any), and what is open. It asks to stay with what the board says.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: suggestions in the panel, formatted answers, copying and placing an answer.

## Impact

- Frontend only, apart from the instructions: `AssistantPanel.tsx`, a small renderer `assistantText.tsx` (no new dependency), `assistant.ts`, texts in eight languages.
- Backend: two sentences in `AssistantRuns.INSTRUCTIONS` (which formatting the panel shows).
- Related: #346 gives the pointers and the votes a summary rests on; #348 adds suggestions for conclusions.
