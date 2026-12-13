# Design: Chat on a board

## Context

The live connection of a board (`BoardRooms`, `/ws/boards/<id>` for members and `/ws/guest/<token>` for guests) already carries comments (`comment`/`uncomment`, stored in `element_comments`) and unstored live reactions. Comments show in `CommentsPanel`, an island at the right edge. Guests (#13) are rows in `board_guests`, not accounts.

## Goals / Non-Goals

**Goals:** one chat per board over the existing connection; stored, paged, deletable; works for guests; translated.

**Non-Goals:** direct messages, threads, editing, reactions on messages, mentions with notifications, mail or push notifications, attachments, the chat over MCP, an admin switch. Each can become its own issue.

## Decisions

- **Over the existing socket, not REST.** Messages go as `chat {id, text}`, deletes as `unchat {id}`, older pages as `chat_more {before}`; the server answers to all with `chat {messages}` / `unchatted {id}`, and to the asker with `chat_page {before, more, messages}`. Same seq/ack path as comments, so offline sends follow the comment rules (refused while offline with an announcement). Alternative REST endpoints would need a second auth path for guests.
- **Not in the board's welcome message.** Opening a board stays as fast as today: after connecting, the browser asks `chat_unread {after}` with the time until which it read the chat on this device and gets the count of others' messages since. The first page loads when the panel opens (`chat_more {before: null}`), and again after a reconnect if it was loaded.
- **Table** `board_chat_messages (id uuid pk, board_id fk boards on delete cascade, account_id fk accounts on delete cascade null, guest_id fk board_guests on delete set null null, guest_name text null, text 1–1000, created_at)`, index `(board_id, created_at desc)`. A guest's name is copied so the message survives the guest link. Account name is joined live, like comments. Pruning to 2000 runs in the insert's transaction (`DELETE … WHERE id IN (SELECT … OFFSET 2000)`).
- **Unread mark per device** in `localStorage` `boardcraft.board.chat.<boardId>` = the server time of the newest message read; on a first visit it is set to the server's time, so nothing counts as unread. Per account on the server would need writes on every read; per device is enough for a badge.
- **Panel** reuses `Island` styling, fixed to the right edge below the people island, `translate-x` transition (none with reduced motion); full screen sheet under 768 px. The store holds `chatOpen` and closes `commentsOf` when it opens, and the other way round.
- **Links** are found with a small regex on http(s) and rendered as `<a target="_blank" rel="noopener noreferrer">`; no HTML from messages is ever rendered.
- **Rate limit** in the connection, a sliding window like live reactions (10 per 10 s); refusal `chat_too_fast` shows a translated hint.

## Risks / Trade-offs

- [Chat history grows per board] → capped at 2000 messages.
- [Guests can write anonymously] → only through links the owner made; owner deletes messages and can remove the guest (#13); rate limit.
- [Second panel on the right competes with comments and later #143] → one panel at a time; the slide-in spot is shared.

## Migration Plan

Additive migration `V27__board_chat.sql` (renumber if another PR takes 27). Rollback drops the table; nothing else depends on it.
