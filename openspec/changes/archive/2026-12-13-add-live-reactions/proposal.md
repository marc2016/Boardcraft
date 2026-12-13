# Live reactions on a board

Issue: #203

## Why

In a workshop or a presentation people want to give quick feedback, like the reactions in a video call, without putting anything on the board. Reactions on sticky notes (#42) belong to one note and are stored; nothing yet lets everybody cheer at once.

## What Changes

- A "React" button next to the people at the top right opens a row of six emoji: 👍 ❤️ 👏 😂 😮 🎉.
- A chosen emoji rises from the bottom right of the screen of everybody who has the board open, with the sender's name, and fades out after about three seconds. Several at once take different lanes.
- Every member may send, viewers too. The server passes them on live only: nothing is stored, nothing goes into the board's history or undo.
- The server lets each connection send at most 10 reactions in 10 seconds and drops the rest.
- With reduced motion the emoji fades in and out where it is, without rising.

## Capabilities

### New Capabilities

- `live-reactions`: sending and showing live reactions on a board.

### Modified Capabilities

## Impact

Server: live message `live` in `BoardRooms`, with the fixed set and a limit per connection. Web app: store and sync, `LiveReactions` overlay and the button in `PeopleIsland`, texts in all eight languages. No migration.
