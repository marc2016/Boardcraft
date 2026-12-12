## Context

Reactions (#42) are kept apart from elements in `element_reactions` and travel over the live connection; every role may react. Comments follow the same pattern.

## Decisions

- **Own table** `element_comments` (id, board, element, account, text, created_at), cascading with the element and with the account. Comments are not element data, so they do not touch versions, undo or the 500-ms store cycle.
- **Not in the undo history.** A comment is written and deleted; undo of the board does not touch it.
- **Who.** Every member may comment, viewers too (same as reactions). Writers delete their own; the owner deletes any. No editing of comments in this first step.
- **What.** Every element but lines and pen strokes. Text 1–2000 characters, trimmed; at most 200 comments per element.
- **Wire.** `comment {element, id, text}` with a client id, so a repeat after a lost connection counts once; `uncomment {id}`; the server answers with `comments {elements, comments}`, the complete list of the named elements, so a browser that missed a message still ends right. `init` carries all comments of elements that are not deleted; a restored element brings its comments.
- **Look.** Panel on the right below the timer; a white badge with a speech bubble and the count at the element's top-left corner (top-right is for locks and stacks). Copies of elements do not take comments along; board files (#63) do not carry them.
- **Not part of this:** mentions, notifications by email, editing, resolving threads.
