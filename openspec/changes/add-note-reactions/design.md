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
    emoji      text        NOT NULL
        CHECK (emoji IN ('thumbs-up', 'thumbs-down', 'heart', 'party', 'laugh', 'thinking')),
    account_id uuid        NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL,
    PRIMARY KEY (board_id, element_id, emoji, account_id),
    FOREIGN KEY (board_id, element_id) REFERENCES board_elements (board_id, id) ON DELETE CASCADE
);
```

The emoji are stored and sent by name, not as characters: ❤️ is two code points, and a name cannot be spelled two ways. The browser maps the names to the characters. The note's row is not touched by a reaction. Reactions are a set: adding is `INSERT … ON CONFLICT DO NOTHING`, taking back is a `DELETE` of one row. Concurrent reactions from different people are different rows and cannot overwrite each other, and a repeated message changes nothing.

*Alternative:* a `reactions` map inside the note's `data`. Rejected: the element is last-writer-wins, so two votes at the same moment would lose one, and a reaction would raise the note's version and be held back while somebody drags it. It would also make viewers send `put`, which would have to be opened up and then narrowed again.

A deleted note keeps its row as a tombstone, so its reactions stay in the table and come back with undo. They go when the tombstone is purged (cascade), when the board is purged, or when the account is deleted. Removing a member leaves their reactions; the name is read from `accounts` when sending.

### Messages on the live connection

| Direction | Message | Meaning |
| --- | --- | --- |
| browser → server | `{type: "react", seq, element, emoji, on}` | Give (`on: true`) or take back (`on: false`) one's own reaction |
| server → all | `{type: "reactions", by, seq?, reactions: [{element, emoji, people: [{accountId, name}]}]}` | For each (note, emoji) named, the complete list of people behind it, after the change |
| server → browser | `init.reactions: [{element, emoji, people}]` | All reactions of live notes when connecting |

The server answers with the complete list for one (note, emoji), not with a delta. A browser that missed or reordered a message still ends with the right state, and the echo to the sender with its `seq` takes the entry out of the outbox like an element echo does. The sender is told even when nothing changed.

`react` is allowed for every role. The server checks: the emoji is one of the six; the element is in `room.live` and its type is `note`. Anything else is answered with `refused` and the code `invalid_reaction`, which makes the browser connect again and take the server's state. A reaction to a note that is gone stores nothing and is answered to the sender alone with an empty list for that note, so that the outbox entry settles without a reconnect.

A note that comes onto the board through a `put`, new or restored from its tombstone, brings its reactions: after the `elements` message the server sends one `reactions` message with everything stored for these notes. This covers a duplicate as well as undoing a deletion for people who opened the board after the deletion. The work happens inside `synchronized (room)` like `put` and `delete`, so a reaction and a deletion of the same note are ordered.

### Copying reactions with a duplicate

`duplicateSelection` adds `copyOf: <source id>` to each copied note in its `put`. `ElementCheck` keeps the field for notes only and the server does not store it. When the server stores a note with `copyOf` that did not exist before (no row, not even a tombstone), and the source is a live note on the same board, it copies the source's reaction rows to the new id in the same transaction, then sends one `reactions` message per copied emoji. `blankCopy` does not set `copyOf`, so a connected copy starts empty. Redoing a duplicate puts the same id again; its row already exists, so nothing is copied twice and the old reactions come back with the tombstone.

*Alternative:* the browser sends the copied reactions itself. Rejected: it would have to send reactions in other people's names, which the server must never accept.

### Reactions in the browser store

`BoardStore` keeps `reactions: Map<elementId, Map<Emoji, Person[]>>` next to the elements, filled from `init` and replaced per (note, emoji) by `reactions` messages. Drawing reads it with the note; a deleted note is not drawn, so its chips go with it without extra work.

The history gets a second kind of change: `{kind: "reaction", element, emoji, on}` beside the element change. A step holds only one kind. Undo sends the opposite `react`, redo sends the same again. Undo of a reaction to a note that is gone does nothing, like undo of other changes to a gone element. Viewers get a history too, which holds only reaction steps; "Undo" and "Redo" are shown to a viewer once it is not empty.

The person's own reaction is shown at once (optimistic) and corrected by the server's `reactions` message. A refusal puts back the list the server sent last.

### Where the chips sit and how one reacts

The chips are buttons in an HTML layer above the canvas (`ReactionChips`), next to the remote pointers, not part of the SVG. Each note's row of chips is placed at the note's bottom-left corner with a CSS transform of the view, so that it moves and zooms with the note, half overlapping the bottom edge, and wraps to a further row when the note is narrow. HTML buttons give focus, hover, long press and the names popup without hit testing of their own in `Canvas`; a press on a chip does not start a gesture on the board. The chips are not part of the note's bounds for selection or docking, so moving, resizing and docking points behave as before. While an editor has the note selected, its chips move down by 30 screen pixels, below the bottom handle and docking point, so that these stay free to grab.

*Alternative:* drawing the chips in `ElementView` inside the SVG, where they would lie in the note's own place in the order. Rejected for now: buttons inside the SVG need their own hit testing and focus handling. The cost: chips lie above every element, also above a note that covers their own.

To react: the bar at the selection gets a "React" button (smiley icon) when exactly one sticky note is selected; it opens a row of the six emoji. Viewers can select a single note for this, but get no handles, docking points or other buttons. A chip is a button of its own: a click toggles one's own reaction with that emoji, hover shows the names after 300 ms, a long press of 500 ms on touch shows them without toggling. The chip holding the person's own reaction has a ring in the person's colour.

## Risks / Trade-offs

- [Chips lie above all elements, also above a note that lies on their own] → Accepted for now; notes rarely overlap at their bottom edge, and the chips stay small.
- [Selecting notes as a viewer could be read as being allowed to change them] → Viewers' selection shows no handles and no bar except "React"; the server refuses their `put` and `delete` as before.
- [A note with many reactions gets crowded] → Six emoji at most, counts instead of avatars, names only on hover.
- [Emoji look different on each system] → Accepted. The emoji are stored as text; no image font is added.
- [The extra foreign key slows down purging tombstones] → The table has the element in its primary key prefix, so the cascade uses the index.
- [Reactions of removed members could surprise the owner] → They keep their names, so it is visible whose they are. Taking them back is only possible for their author, by design.

## Migration Plan

One new Flyway migration (`V6__element_reactions.sql`) that only adds a table; nothing existing changes. Older browsers that are still open ignore the unknown `reactions` message and field. Rolling back the server leaves the table unused.
