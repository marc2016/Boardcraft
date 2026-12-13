# Tasks

## 1. Server

- [ ] 1.1 Migration `V27__board_chat.sql` with `board_chat_messages` and index; `mvnw verify` runs it
- [ ] 1.2 `BoardChat` repository: add (idempotent by id, prune to 2000), page before an id (50), delete, count since; repository test
- [ ] 1.3 `chat`, `unchat`, `chat_more` in `BoardRooms` for members and guests, with length check, delete rights (own / owner), rate limit 10 per 10 s and refusals; socket tests for viewer, guest, editor deleting another's message, too fast, empty, too long, sent twice
- [ ] 1.4 Welcome message carries the newest chat id and the unread count since the id the client sends; test
- [ ] 1.5 Messages go with the board (purge) and the account (removal); not copied by duplicate, templates or file export; tests

## 2. Browser

- [ ] 2.1 Chat state in the store and `sync.ts` (send, delete, page, receive, unread); unit tests
- [ ] 2.2 `ChatPanel.tsx`: list with grouping, own as "You", links, "New messages" button, field with Enter/Shift+Enter, delete; slide in/out, reduced motion, Escape and focus return; one panel at a time with comments
- [ ] 2.3 "Chat" button with unread badge (99+) in `PeopleIsland.tsx`, also for guests; unread mark in `localStorage`; screen-reader announcement
- [ ] 2.4 Phone layout: panel covers the board under 768 px
- [ ] 2.5 Texts in all eight languages (en, de, fr, es, it, nl, pl, pt), informal; `tsc` passes; check the panel in German

## 3. Checks

- [ ] 3.1 e2e: two people chat, badge counts and clears, delete own, viewer writes, guest writes with "Guest" tag, phone layout; passes in Chromium
- [ ] 3.2 Real app with two browsers: messages live, kept after reload; `scripts/check-openspec-issues.sh` and `openspec validate chat-on-a-board --strict` pass

## Workflow follow-up

- Archive the change and open the PR with `Closes #241`.
