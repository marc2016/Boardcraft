# Design

## Context

`frontend/src/whiteboard/assistant.ts` keeps up to 40 turns per board in `sessionStorage` (text, step lines, state, error code, a waiting delete) and sends the last ten as `history` and the ids of the last changed elements as `lastChanged` with each request. The server keeps nothing ("The server SHALL NOT store or log the texts of requests and answers"), which let every server instance answer every request and kept the privacy story short.

`SecretBox` encrypts with AES-256-GCM under `BOARDCRAFT_ENCRYPTION_KEY`, with a scope as associated data. Without that variable no key can be stored, so wherever the assistant runs on a stored key, the variable exists.

## Variants

1. **On the server, private per person and board (chosen).** Survives tabs and devices. Costs a table, encryption, retention and a new sentence in the privacy note.
2. In the browser's `localStorage` per board. No server change and survives closing the tab, but not the change of device, which is the common case (phone and laptop), and a shared computer would show the next person the conversation.
3. On the server, shared by everybody on the board. Rejected: private questions would become public, and two people's threads would mix ("make them blue" after somebody else's request).

## Goals / Non-Goals

Goals: the conversation follows the person; nobody else can read it; it does not live forever; a server can opt out.

Non-goals: several conversations per board with titles; search in old conversations; sharing a conversation; keeping attached pictures (#344); live sync between two open tabs of one person.

## Decisions

### 1. Storage

```
assistant_conversations (id, board_id, account_id, updated_at, unique (board_id, account_id))
assistant_turns (conversation_id, position, role, created_at, body bytea)
```

`body` is the encrypted JSON of a turn as the panel shows it: text, step lines, state, error code, the ids the turn created or changed, the count of attached pictures, and for a waiting delete only its count (the token is not stored; after a reload the prompt shows as expired). The associated data of the encryption is the conversation id and the position, so a row moved elsewhere does not decrypt. Board and account ids stay readable for deleting; nothing of the content is. Foreign keys with `ON DELETE CASCADE` on board and account.

At most 40 turns are kept per conversation; older ones are deleted when a new one is written. A nightly purge deletes conversations whose `updated_at` is older than 30 days. When a person's membership of a board ends (removed, left, a shared folder taken back), the conversation is deleted in the same transaction: a trigger on `board_members` does it, so that every place that ends a membership is covered without knowing about the assistant.

### 2. Writing

The request endpoint appends the person's turn before calling the model and the assistant's turn when the request ends, however it ends (done, stopped, failed, waiting for a tap). If the server stops in between, the person's turn is there without an answer and shows as stopped. A confirmed delete updates its turn.

### 3. The context comes from the server

`history` and `lastChanged` leave the request body. `AssistantRuns` takes the last ten turns and the changed ids of the last assistant turn from `AssistantConversations`. This also closes a small gap: the history was whatever the browser said it was. With keeping switched off, the browser sends both as today and the server accepts them only then.

### 4. Reading and clearing

`GET /api/boards/{id}/assistant/conversation` returns the turns of the person who asks; there is no way to name another account. The panel loads them when it opens and again when the tab becomes visible after ten minutes. `DELETE` on the same address removes the conversation. "Clear conversation" sits in the panel's menu and asks once ("Delete this conversation for good?").

Administrators have no view of conversations, and the admin log records only that a conversation was cleared by the purge, never content.

### 5. The switch

Instance setting "Keep assistant conversations" (on for a new instance and after the update) in the administration's section "AI assistant", with the hint "Kept encrypted for 30 days, visible only to the person". Switching it off deletes all stored conversations after a confirmation and makes panels fall back to the tab.

### 6. Privacy note

The note at first opening gets the sentence of the proposal when keeping is on. People who already dismissed the note on a board see it once more, because what happens to their text changed. Logs still hold no texts.

### 7. Several server instances

The conversation is in the database, so every instance reads the same. The rule "one request at a time per person and board" stays per instance as today (#19 covers the rest).

## Risks / Trade-offs

- **Texts of people on the server.** Encrypted, private, 30 days, clearable, and a switch for operators who want none of it.
- **Losing `BOARDCRAFT_ENCRYPTION_KEY`** makes stored conversations unreadable; they are then dropped at the first read that fails, and the panel starts empty.
- **A longer request path** (two writes per request). Small next to a model call.

## Open Questions

None. Marc chose variant 1 on Dec 19.

## As built

- The purge runs hourly with the other jobs of the server, not nightly.
- A waiting delete read back from the server shows as expired; one that was confirmed shows how many elements went.
- The panel asks once before "New conversation" deletes what the server keeps; the admin switch asks before switching off.
- With keeping on, the panel sends neither `history` nor `lastChanged`, and the server ignores them if they come.
