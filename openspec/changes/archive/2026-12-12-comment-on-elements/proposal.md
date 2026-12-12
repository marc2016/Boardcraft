# Comment on elements

Issue: #11

## Why

People discuss what is on a board, but today they can only react with an emoji (#42). Questions, answers and notes about a sticky note or a shape need a place next to it that everybody sees live.

## What Changes

- Every member, viewers too, can write comments on an element (all types but lines and pen strokes), from "Comments" in the selection bar.
- A panel at the right edge shows the element's comments with writer and time, and a field to write another (Enter sends, Shift+Enter makes a new line).
- Elements with comments carry a badge with the count at their top-left corner; it opens the panel.
- One's own comments can be deleted; the board's owner can delete any.
- Comments are shared live, kept by the server in their own table, hidden while their element is deleted and back when it is restored.

## Capabilities

### New Capabilities

- `element-comments`: writing, showing, deleting and storing comments on elements.

### Modified Capabilities

## Impact

Server: migration `V17__element_comments`, `ElementComments`, new live messages `comment`, `uncomment` and `comments` in `BoardRooms`. Web app: `comments.ts`, store and sync, `CommentsPanel`, `CommentBadges`, selection bar.
