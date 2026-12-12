## Context

The server keeps the last version it receives. The client keeps its own change to an element while it is on its way (`isMine`) and drops the remote version except for its number, so its own put later overwrites the other person's text.

## Decisions

- **Merge in the client, not on the server.** The client knows what its typing started from; the server only sees whole texts. A merge in the client needs no protocol change and no server state.
- **Base = the text the server last sent** for the element (from `init`, from others' changes and from the echo of one's own). When another person's text arrives while one's own change is pending, `mergeTexts(base, own, theirs)` gives the text that is shown and sent again. The server ends with the merged text because that put comes last; the other person, who sees the own put arrive first, merges the same way if still typing, or simply takes the merged text when it arrives.
- **One changed range per side**, found from the common start and end. That is exact for one person typing in one place between two messages (twenty a second while typing), which is the common case. Overlapping changes keep the typed text of both instead of picking one.
- **No CRDT.** A full sequence CRDT (Yjs or similar) would merge any edit but means a new data model for text and server support; this change removes the lost-text bug with a few dozen lines and can be replaced later.
- **Caret.** The text field remembers its text and selection; when the text changes from outside, the caret is moved with `caretAfter`, so text inserted before it shifts it and text after it leaves it.
- **Only `text`.** Labels of lines, parking lots and inboxes, and the entries of to-do lists (which already merge per entry), stay as they are.
