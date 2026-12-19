# Tasks

## 1. Server

- [ ] 1.1 Migration: `assistant_conversations`, `assistant_turns`; instance setting `assistant_keep_conversations` (on)
- [ ] 1.2 `AssistantConversations`: append with encryption, last turns, clear, cap of 40, purge after 30 days in the nightly jobs
- [ ] 1.3 Request endpoint: write both turns, read history and last changed ids from the store; accept them from the browser only when keeping is off
- [ ] 1.4 `GET` and `DELETE /api/boards/{id}/assistant/conversation`
- [ ] 1.5 Delete with the board, the account and the end of a membership; nothing in board files, copies and templates
- [ ] 1.6 Admin switch with deletion of everything stored when switched off

## 2. App

- [ ] 2.1 Load the conversation when the panel opens; session storage only when keeping is off
- [ ] 2.2 "Clear conversation" with its question; a stored waiting delete shows as expired
- [ ] 2.3 Privacy note with the new sentence, shown again once; admin switch; all eight languages; check in German

## 3. Checks

- [ ] 3.1 Backend tests: a second device reads the turns; another member, an owner and an administrator cannot; rows are unreadable in the database; cap, purge, clear; removal with membership, board and account; "make them blue" works from the stored turn; switch off
- [ ] 3.2 e2e: ask, reload in a new tab, the conversation is there; clear
- [ ] 3.3 `openspec validate assistant-kept-conversation --strict` and `scripts/check-openspec-issues.sh`
- [ ] 3.4 Before archiving: read "What the assistant knows" and "Privacy note" in the main spec again and keep what other changes (#344) wrote into them
