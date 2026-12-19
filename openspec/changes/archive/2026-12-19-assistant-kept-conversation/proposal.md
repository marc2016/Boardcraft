# Proposal

Issue: #345

## Why

The conversation with the assistant lives in the browser tab. Closing the tab, or going from the phone to the laptop, loses it: what was asked, what the assistant answered, and the thread that lets "make them blue" work. For a workshop prepared on one evening and run the next morning that is a real loss. The issue asks to decide whether to keep it on the server.

## What Changes

- **The conversation is kept on the server, per person and board.** It is there again when the person opens the panel later, in another tab or on another device. Nobody else sees it: not other people on the board, not its owners, not administrators.
- **Encrypted and short-lived.** Turns are stored encrypted under `BOARDCRAFT_ENCRYPTION_KEY`, at most the last 40, and deleted 30 days after the last one. A button "Clear conversation" in the panel deletes them at once. They go with the board, with the account, and when the person loses access to the board. They are not part of board files, copies, templates or the history.
- **The server builds the context.** The browser no longer sends the last turns and the last changed elements with a request; the server reads them from the stored conversation.
- **Can be switched off.** An administrator can switch keeping conversations off for the server. Then nothing is stored and the conversation lives in the tab as today.
- **The privacy note says it.** "Your conversation is kept for you for 30 days. Only you can see it; you can clear it at any time."

Not chosen: one conversation shared by everybody on the board. A question to the assistant is often a private one ("what did I miss?"), the chat exists for talking together, and what the assistant does on the board is visible to all anyway.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: where the conversation lives, who sees it, how long, clearing it, what goes with a request.
- `administration`: the switch for keeping conversations.

## Impact

- Backend `app.boardcraft.assistant`: migration with `assistant_conversations` and `assistant_turns`; `AssistantConversations` (append, read, clear, purge); the request endpoint writes turns and reads history; `GET` and `DELETE /api/boards/{id}/assistant/conversation`; purge with the nightly jobs; removal with board, account and membership.
- Frontend `assistant.ts` and `AssistantPanel.tsx`: load on opening, "Clear conversation", session storage only when keeping is off; texts in eight languages; the admin switch.
- `deploy/backup.sh` already saves the database and `.env`, which is all a restore needs.
