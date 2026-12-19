# Proposal

Issue: #362

## Why

People often don't know what the AI assistant can do. An empty panel showed one line of
text and an empty field.

## What Changes

- An empty panel greets the person and shows cards to tap, chosen by the board: an empty
  board gets "Build a retrospective", "Brainstorm ideas" and "Create a mind map"; a board
  with content gets "Tidy up the board" (#361) and "Summarise on a sticky note"; a selection
  gets "Sort the selection" and "Mind map from the selection".
- Every panel offers "What can you do?": a fixed, translated overview of the assistant's
  abilities with examples, answered without a model call. An example goes into the field.
- Cards that need a topic ("Brainstorm ideas", "Create a mind map") put the start of a
  request into the field instead of sending it.
- Viewers get only the overview; the questions about a board stay in the row of suggestions
  above the field (#347/#348), so that no request is offered twice.
- A button in the panel's header shows the cards again during a conversation.

## Impact

- `frontend/src/whiteboard/AssistantPanel.tsx`, `assistant.ts`, i18n in all eight languages
  (the old intro texts go).
- No server change: the cards send ordinary requests.
