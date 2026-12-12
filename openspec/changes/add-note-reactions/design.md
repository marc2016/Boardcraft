# Design

## Context

Every element is one row in `board_elements` with its `data` as JSON and a `version` the server raises on each change; the highest version wins (`BoardElements`, `BoardRooms.put`). A deleted element keeps its row as a tombstone for 30 days so that undo can bring it back. Only editors may send `put` and `delete` (`requireEditor`); viewers' connections receive everything and send only `cursor`, `selection` and `ping`.

In the browser, `BoardStore` holds the elements and a history of steps, each a list of `Change {id, before, after}` for elements. `BoardSync` sends what changed with a sequence number and keeps every message in an outbox until the server echoes it, so that nothing is lost on a reconnect. `duplicateSelection` in `actions.ts` makes copies with new ids from the selected elements; `blankCopy` makes the connected copy without text.

Names of people come from `accounts.display_name`; the presence list only knows who is on the board now.

## Goals / Non-Goals

**Goals:**

- Two people reacting at the same moment never lose a reaction.
- Viewers can react without getting any other way to change the board.
- Reactions need nothing new in the element model, so existing sync, undo and conflict rules for elements stay as they are.

**Non-Goals:**

- Reactions on shapes, text, pens and lines. The table and messages name an element, so they can be opened to other types later by widening one server check and the UI.
- Choosing emoji freely or from a full picker.
- Showing reactions in the export image or the overview preview.
- Notifications about reactions, and sorting or filtering notes by votes.
- Limiting how many votes a person has on a board ("dot voting" budgets). That can come as its own issue.

## Decisions

### Reactions in their own table, not in the note's data

```sql
CREATE TABLE element_reactions (
    board_id   uuid        NOT NULL,
    element_id uuid        NOT NULL,
    emoji      text        NOT NULL CHECK (emoji IN ('👍','👎','❤️','🎉','😄','🤔')),
    account_id uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL,
    PRIMARY KEY (board_id, element_id, emoji, account_id),
    FOREIGN KEY (board_id, element_id) REFERENCES board_elements (board_id, id) ON DELETE CASCADE
);
```

The note's row is not touched by a reaction. Reactions are a set: adding is `INSERT … ON CONFLICT DO NOTHING`, taking back is a `DELETE` of one row. Concurrent reactions from different people are different rows and cannot overwrite each other, and a repeated message changes nothing.

*Alternative:* a `reactions` map inside the note's `data`. Rejected: the element is last-writer-wins, so two votes at the same moment would lose one, and a reaction would raise the note's version and be held back while somebody drags it. It would also make viewers send `put`, which would have to be opened up and then narrowed again.

A deleted note keeps its row as a tombstone, so its reactions stay in the table and come back with undo. They go when the tombstone is purged (cascade), when the board is purged, or when the account is deleted. Removing a member leaves their reactions; the name is read from `accounts` when sending.

### Messages on the live connection

| Direction | Message | Meaning |
| --- | --- | --- |
| browser → server | `{type: "react", seq, element, emoji, on}` | Give (`on: true`) or take back (`on: false`) one's own reaction |
| server → all | `{type: "reactions", by, seq?, element, emoji, people: [{id, name}]}` | The complete list of people behind this emoji on this note, after the change |
| server → browser | `init.reactions: [{element, emoji, people}]` | All reactions of live notes when connecting |

The server answers with the complete list for one (note, emoji), not with a delta. A browser that missed or reordered a message still ends with the right state, and the echo to the sender with its `seq` takes the entry out of the outbox like an element echo does. The sender is told even when nothing changed.

`react` is allowed for every role. The server checks: the emoji is one of the six; the element is in `room.live` and its type is `note`. Anything else is answered with `refused` and the code `invalid_reaction`; a deleted note answers `gone` without storing anything. The work happens inside `synchronized (room)` like `put` and `delete`, so a reaction and a deletion of the same note are ordered.

### Copying reactions with a duplicate

`duplicateSelection` adds `copyOf: <source id>` to each copied note in its `put`. `ElementCheck` keeps the field for notes only and the server does not store it. When the server stores a note with `copyOf` that did not exist before (no row, not even a tombstone), and the source is a live note on the same board, it copies the source's reaction rows to the new id in the same transaction, then sends one `reactions` message per copied emoji. `blankCopy` does not set `copyOf`, so a connected copy starts empty. Redoing a duplicate puts the same id again; its row already exists, so nothing is copied twice and the old reactions come back with the tombstone.

*Alternative:* the browser sends the copied reactions itself. Rejected: it would have to send reactions in other people's names, which the server must never accept.

### Reactions in the browser store

`BoardStore` keeps `reactions: Map<elementId, Map<Emoji, Person[]>>` next to the elements, filled from `init` and replaced per (note, emoji) by `reactions` messages. Drawing reads it with the note; a deleted note is not drawn, so its chips go with it without extra work.

The history gets a second kind of change: `{kind: "reaction", element, emoji, on}` beside the element change. A step holds only one kind. Undo sends the opposite `react`, redo sends the same again. Undo of a reaction to a note that is gone does nothing, like undo of other changes to a gone element. Viewers get a history too, which holds only reaction steps; "Undo" and "Redo" are shown to a viewer once it is not empty.

The person's own reaction is shown at once (optimistic) and corrected by the server's `reactions` message. A refusal puts back the list the server sent last.

### Where the chips sit and how one reacts

The chips are drawn by `ElementView` as part of the note, in board units, starting at the note's bottom-left corner and half overlapping the bottom edge, so that they move and zoom with it. They wrap to a second row when the note is narrow. They are not part of the note's bounds for selection or docking, so moving, resizing and docking points behave as before.

To react: the bar at the selection gets a "React" button (smiley icon) when exactly one sticky note is selected; it opens a row of the six emoji. Viewers can select a single note for this, but get no handles, docking points or other buttons. A chip is a button of its own: a click toggles one's own reaction with that emoji, hover shows the names after 300 ms, a long press of 500 ms on touch shows them without toggling. The chip holding the person's own reaction has a ring in the person's colour.

## Risks / Trade-offs

- [Selecting notes as a viewer could be read as being allowed to change them] → Viewers' selection shows no handles and no bar except "React"; the server refuses their `put` and `delete` as before.
- [A note with many reactions gets crowded] → Six emoji at most, counts instead of avatars, names only on hover.
- [Emoji look different on each system] → Accepted. The emoji are stored as text; no image font is added.
- [The extra foreign key slows down purging tombstones] → The table has the element in its primary key prefix, so the cascade uses the index.
- [Reactions of removed members could surprise the owner] → They keep their names, so it is visible whose they are. Taking them back is only possible for their author, by design.

## Migration Plan

One new Flyway migration (`V6__element_reactions.sql`) that only adds a table; nothing existing changes. Older browsers that are still open ignore the unknown `reactions` message and field. Rolling back the server leaves the table unused.
