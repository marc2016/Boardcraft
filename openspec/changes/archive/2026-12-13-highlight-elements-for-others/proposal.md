# Highlight elements for everybody on the board

Issue: #242

## Why

In a meeting people often say "look at this note" and the others have to search for it. Following a person's view (#30) moves the whole view along and has to be started by the one who looks; nothing lets a person point the others to one element for a moment, so that each of them decides whether to go there.

## What Changes

- "Show to everyone" in the menu of the selection (right click, long press), in the selection bar of viewers, and Shift+P highlight the selected elements for everybody on the board.
- The elements glow for a few seconds on every screen that shows them, with the sender's name in their colour.
- Whoever does not see all of them in their view gets a small popup that floats above the bottom of the screen, not at its top edge: the sender's name, what they show, and two buttons, "Jump there" and "Dismiss". "Jump there" glides the view to the elements and lets them glow again. The popup closes by itself after 12 seconds.
- Every member may highlight, viewers and guests too. Nothing is stored, nothing goes into the history or undo.
- The server passes the message on live only, checks that the elements are on the board and lets each connection send at most 5 in 10 seconds.

## Capabilities

### New Capabilities

- `element-highlights`: highlighting elements for everybody on the board, the glow, the popup and jumping there.

### Modified Capabilities

## Impact

Server: live message `highlight` in `BoardRooms`, with a check of the ids and a limit per connection; no migration. Web app: store and sync, a menu item and Shift+P, the glow on the board, the popup `HighlightNotice` above the bottom islands, and a gliding move of the view. Texts in all eight languages. Related: #30 (follow a view), #203 (live reactions), #42 (reactions on notes), #241 (chat).
