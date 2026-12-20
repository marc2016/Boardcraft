# Design

## Context

To-do lists already change one entry at a time through a `todo` message that the server applies to the stored list (`TodoChanges`), so that two people never take back each other's changes; their editor writes, adds, removes and moves entries. Mood meters (#323) brought one answer per person under a key only that person's browsers can compute (`voter` in `init`, `MoodVotes.key`), a hidden pointer on anonymous elements, and history steps without a person. A ranking needs both: a shared list whose entries move one at a time, and optional own orders, one per person.

## Goals / Non-Goals

**Goals:**
- Sorting is one drag on an entry, also on touch; moves of different entries at the same moment both take effect.
- Writing entries works like a to-do list, including undo.
- Own rankings combine into one order that everybody understands: places by average place.
- Anonymous own rankings tell nobody on the screen or in the time machine who sorted how.

**Non-Goals:**
- Notes that stay notes inside the ranking (like table cells). A dropped note becomes an entry; undo brings the note back.
- Other ways of combining (Borda count, pairwise), weights, or hiding the result until a reveal. They can follow as their own issues.
- Sorting with the keyboard outside the editor; in the editor, Alt+Up and Alt+Down move an entry, as in a to-do list.

## Decisions

### 1. One element, its height follows from its entries

`ranking` holds `x`, `y`, `w`, `color` (a note colour, default blue), `title`, `entries` (`{id, text, color?}`, at most 50, text at most 200 characters), `top` (highlighted places, 0 to 10, default 3), `frozen`, `own` and `named` (each true or missing), `ranks` (`{key, order, name?}`: one own order per person) and `locked`. Like a to-do list its height follows from its title and entries at its width, so only its width is resized.

### 2. Messages

`{type:'ranking', element, op}`:

- `add {entry, after}`, `text {entry, text}`, `remove {entry}`, `move {entry, after}` change the shared list, made by the server to the stored list as for to-do lists. `after` is the id of the entry it follows, null for first.
- `rank {order}` sets the sender's own order (entry ids, each once), `unrank` takes it back, `clear` takes all own orders back. The key of the sender's order is `MoodVotes.key(voter, ranking id)`, computed by the server; on a named ranking the order carries the sender's name.

A frozen ranking refuses every op (`frozen`). A locked ranking can still be sorted (`move`, `rank`, `unrank`), but not written or cleared. Editors may send it, guests who may edit too. A put of a ranking that is on the board keeps the stored `entries` and `ranks`; a new one (a copy, a paste) keeps the entries sent but starts without own orders; one brought back by undo keeps what was sent. Shared-list ops are undo steps like to-do ops (with their inverse); own orders are not, like mood answers.

### 3. The combined order

Each own order is completed with the entries it lacks, in the order of the shared list, and ids that are no entry any more are dropped. An entry's average place is the mean of its places over all own orders; the result sorts by average place, ties by the shared list. Without own orders the result is the shared list. The result shows each entry's average ("Ø 1.7") and the header says how many people sorted.

### 4. Views

A ranking with `own` shows each viewer either their own order ("Mine", sortable) or the result. The view is a choice of the viewer, kept on the device for the session, and toggled with a chip in the header of the ranking or in the selection bar; it starts on "Mine", or on the result once frozen. Before a person sorts, their order is the shared list. Pictures, PDF and the minimap always show the result. Without `own`, everybody sorts the shared list.

### 5. Look and hit areas

A ranking is a tinted card in its colour, like a to-do list: the title on top, and below it one row per entry with a round place badge, the text, and in the result its average. Places up to `top` get a filled badge in the card's colour and a stronger row tint. An entry from a note shows a strip in the note's colour at its left. A frozen ranking shows a snowflake in the header. A press on the header moves the ranking; a press on a row starts sorting once the pointer moves a little, and otherwise selects the ranking; a double click opens the editor. While dragging, the row follows the pointer and a line shows where it will land; letting go sends the move.

### 6. Dropping a note

When a drag of a single sticky note ends with the pointer over a ranking that can take entries (editor, not frozen, not locked, fewer than 50 entries), the note is removed and an entry with its text and colour is added where it was dropped, as one undo step.

### 7. Anonymity

On an anonymous own ranking (own and not named) the pointer is hidden on and 16 units around it, as for anonymous mood meters; the store leaves it out of the shared selection; the socket records `rank` and `unrank` without account or guest name.

## Risks / Trade-offs

- With only two people on a board, an anonymous order changing still tells who sorted. Acceptable, as for dots and meters.
- Own orders on a ranking copied to another board, or imported, are dropped on the copy (a new ranking starts without own orders), but an imported file keeps them under keys that belong to nobody there; "Take all back" clears them.
- A dropped note becomes plain text: its formatting, reactions and comments do not come along. Undo restores the note with all of it.
