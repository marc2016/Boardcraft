# Proposal: Chat on a board

Issue: #241

## Why

People working on a board together have no way to write to each other on it. Comments (#11) belong to one element, live reactions (#42) are six emoji, and everything else needs a call or another app. A chat panel that slides in from the side lets everybody on the board, guests included, talk without leaving it.

## What Changes

- A "Chat" button in the people island, next to "React", with a badge counting the messages that arrived since the chat was last open on this device.
- A chat panel that slides in from the right edge of the board and out again; on phones it covers the board. Only one of the chat and the comments panel is open at a time.
- Everybody on the board may read and write: owner, editors, viewers and guests of both kinds of guest link. A message is plain text of 1 to 1000 characters; web addresses become links.
- Messages are kept with the board and shown to people who open it later: the newest 50 when the panel opens, older ones when scrolling up, at most the newest 2000 per board.
- Writers delete their own messages, the owner any message. Messages are not edited.
- Messages are not part of undo, the board history, the time machine, exports or copies of the board, and go with the board and with the account of their writer.
- The server limits messages per connection and refuses what breaks the rules.

## Capabilities

### New Capabilities

- `board-chat`: the chat of a board: who may read and write, what a message holds, the panel and its button, unread messages, deleting, keeping, limits.

### Modified Capabilities

None. Guests already see names of the people on a board, which is all the chat shows of them; `guest-access` names no chat among the things guests may never do.

## Impact

- Backend: migration `V27__board_chat.sql` (table `board_chat_messages`), a `BoardChat` repository in `whiteboard/`, new socket messages `chat`, `unchat` and `chat_more` in `BoardRooms` for members and guests, purge with the board, account removal.
- Frontend: `ChatPanel.tsx`, chat button in `PeopleIsland.tsx`, chat state in the store and `sync.ts`, unread mark in `localStorage`, texts in all eight languages.
- Tests: backend socket tests, frontend unit tests, e2e for writing, guests, deleting and the phone layout.
- Related: #11 comments, #42 reactions, #30 follow, #13 guests, #59 panes, #143 assistant panel (would share the slide-in spot).
