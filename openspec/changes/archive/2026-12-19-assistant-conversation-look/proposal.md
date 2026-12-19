# Proposal

Issue: #358

## Why

The assistant's conversation reads as plain text blocks: one cannot tell who said what at a
glance, nor when a request was made or answered, which matters now that conversations are
kept for 30 days (#345). Answers are already formatted Markdown (#347).

## What Changes

- Requests show as bubbles on the right in the primary colour, answers as framed bubbles on
  the left with the assistant's icon.
- Every turn shows its time; the full date and time are in the tooltip and for screen readers.
- A separator names the day ("Today", "Yesterday", or the date) where a new day starts.
- While an answer is on its way, three moving dots show it.
- The server stores the time with every kept turn, so that kept conversations show their times.

## Impact

- `frontend/src/whiteboard/AssistantPanel.tsx`, `assistant.ts`, i18n in all eight languages.
- `backend/.../assistant/AssistantConversations.java` stores `at` on each turn.
- The board chat (#241) already shows times and keeps its look.
