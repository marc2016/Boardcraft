# Proposal

Issue: #359

## Why

When a request is unclear, the assistant guesses or asks in plain text, and the person
has to type an answer. Like coding agents, it should ask back with options to tap, and
still let the person type an answer of their own.

## What Changes

- A new tool `ask_question` for the assistant only (not the MCP server): one question,
  two to six options with a short label and an optional line of description, optionally
  one marked as recommended, and whether several may be chosen.
- Calling it ends the request; nothing more happens on the board. The server sends the
  question to the panel as an event of its own.
- The panel shows a card with the options as buttons (or check boxes with a send button
  when several may be chosen), the recommended one marked, and a field for an own answer.
  Tapping an option or sending an own answer sends it as the next request; the question
  and its options go along with the earlier turns, so the model knows what was answered.
- A question still open when the person sends another request is shown as skipped.
- The instructions tell the model to ask only when the readings lead to clearly different
  results, at most once per request, and before changing anything.
- New texts in all eight languages.

## Capabilities

### Modified Capabilities

- `board-assistant`: the assistant can ask back with options.

## Impact

Backend `AssistantRuns` (tool, `Outcome.question`, instructions),
`BoardAssistantController` (event `question`). Frontend `assistant.ts`
(`AssistantQuestion`, history, skipping), `AssistantPanel.tsx` (`QuestionCard`),
`lib/api.ts` (event type), messages in all eight languages.
