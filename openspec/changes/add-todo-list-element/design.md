# Design

## Context

An element is stored and sent as a whole: a browser sends `put` with the element's complete `data`, the server checks it (`ElementCheck`), stores it with `version + 1` (`BoardElements.put`) and sends it to everybody. The last `put` of an element wins. In the browser, `sync.ts` keeps one's own change in an outbox and hides what others do to that element until the echo comes back; `store.ts` keeps the history as before and after states of whole elements and replays them with `put`. Reactions are the one exception that is not a whole element: a message `react` changes one row on the server and the answer is the complete state of that reaction.

For a list this means: two people who tick two entries at once would each send the whole list, and the second would undo the first. Undo of a tick would put back the whole list as it was and undo the ticks of others too.

## Goals / Non-Goals

**Goals:**
- Changes of different entries never overwrite each other, also not with a move or resize of the list.
- Undo per step that touches only one's own change.
- Reuse the outbox, echo and `elements` message, so that offline work, retries and the "glide into place" of remote changes work for lists as for everything else.

**Non-Goals:**
- Merging concurrent typing in one entry (#10). An entry's text is replaced as a whole.
- Assignees, due dates, converting sticky notes into entries.
- A general operation framework for every element type.

## Decisions

### 1. A message `todo` with one change of one entry, applied by the server

The browser sends `{ type: 'todo', seq, element, op }`, where `op` is one of

| op       | fields                                   |
| -------- | ---------------------------------------- |
| `add`    | `entry: {id, text, done}`, `after: id \| null` |
| `text`   | `entry: id`, `text`                      |
| `done`   | `entry: id`, `done`                      |
| `remove` | `entry: id`                              |
| `move`   | `entry: id`, `after: id \| null`         |

The server takes the room's lock, reads the stored list, applies the change, checks the result with `ElementCheck`, stores it through `BoardElements.put` (so the version rises as usual) and sends an ordinary `elements` message with the whole list to everybody, the sender included with its `seq`. A change that names a missing entry (removed meanwhile) or a missing list changes nothing and the sender gets the current state, as for a reaction to a deleted note. `add` with an id that exists already, or an `after` that is gone, places the entry at the end, so that a retried message does not duplicate it.

Title, colour, width, place and `hideDone` stay fields of the list that travel with `put`: concurrent changes of those are rare and last-writer-wins is what every other element does.

*Alternatives:* merging whole-list `put`s on the server per entry id would need the base version of each entry and still cannot tell a removal from an entry the sender never saw. Storing entries as rows of their own (like reactions) would need a migration, change copying, templates, previews and deletion, and collide with the migrations of the parallel work. A single JSON element with server-side operations needs neither.

### 2. A `put` of an existing list keeps the stored entries

When `put` stores a `todo` element that is live on the board, the server replaces `entries` in the incoming data with the stored ones before saving. A new element (version 0 before), a duplicate and an element brought back with `restore` keep the entries sent. This makes moving, resizing and recolouring safe against concurrent ticks without any change to how the browser sends a move. The browser may keep sending its entries; they are simply ignored.

### 3. Browser: optimistic change, outbox, history

The store applies a change of an entry to the local list at once (a pure function in a new module `todo.ts`, shared by store, tests and the inverse computation) and hands it to sync, which enqueues the message with the list's id as a pending put, so that remote versions of that list are held until the echo, exactly as for a local `put`. The echo is the server's merged list and replaces the local one.

History gets a third kind of step next to element changes and reactions: `{ todo: { element, op, inverse } }`. The inverse is computed before applying: `done` ↔ `done` with the old state, `text` ↔ old text, `add` ↔ `remove`, `remove` ↔ `add` with the old entry and the id before it, `move` ↔ `move` back after the old predecessor. Undo sends the inverse as a new change, redo the op. When the list or entry is gone, the step does nothing, as an undo of a reaction on a deleted note.

Writing one entry is gathered into one `text` step: the editor sends the text at most every 300 ms while typing (so others see it live) but the history records one step from the text at focus to the text when the entry is left. The title and `hideDone` are fields of the list and use the ordinary element step.

### 4. Drawing and layout

The list is drawn in SVG by `ElementView` like the other boxes, so the canvas, the board preview and the PNG export (and later the PDF export, #65) share it. Layout (`todoLayout`) uses the existing text measuring of `text.ts`: a header line with title and "n of m", then one row per shown entry with a 20 px box and the wrapped text; height = sum of rows plus padding. The height is computed, not stored (like free text), so `TodoData` has no `h`.

The clickable boxes are a hit target of their own in `Canvas.tsx`: a pointer down on a box of a list ticks it (for editors) instead of starting a selection or drag; touch uses the same path. With a selected list, an invisible HTML overlay with real checkboxes gives Tab and Space and screen reader names.

### 5. Editor

A new `TodoEditor.tsx`, an HTML overlay next to `TextEditor.tsx`, with one auto-growing textarea per entry and one for the title, a checkbox and a drag handle per row. Keys: Enter, Backspace, arrows, Alt + arrows, Escape as in the spec. Reordering by drag uses pointer events on the handle and works with a finger.

### 6. Rights

`todo` changes call `requireEditor` on the server like `put`. Viewers get the boxes drawn but no hit target. This keeps "viewers change nothing but their own reactions" true. If workshops later want viewers to tick, it is one check on the server and one in the canvas.

### 7. Limits and colours

200 entries, 1,000 characters per entry, 200 for the title; colours are the sticky-note colours (pale backgrounds with dark text). A whole list stays far below the 150,000 characters of a message (about 200 kB in the worst case of 200 × 1,000; the message limit is checked as for every put, and the browser's editor stops at the limits).

## Risks / Trade-offs

- [The rule "put keeps the stored entries" surprises a future feature that wants to replace entries with `put`] → It is stated in the spec and in `ElementCheck`'s comment; such a feature uses `todo` ops or `restore`.
- [Undo of the deletion of a whole list brings back entries as they were when it was deleted] → That is what undo of a deletion means; nobody could tick a deleted list.
- [Concurrent typing in one entry loses the slower text] → Same as notes today; #10 will improve it for all texts.
- [Parallel work on #72 and #46 edits the same type lists] → Keep additions to the type unions and switch statements small and in alphabetical place to ease merging; whoever merges second resolves.
- [A worst-case list of 200 long entries is heavy to draw] → Entries are wrapped once per change in `todoLayout` and memoised with the element, as text layouts are now.

## Migration Plan

No migration: `todo` elements are new JSON in `board_elements`. Browser and server ship together, and an open tab of the old version is asked to reload by the existing client update check. The drawing code falls back to drawing nothing for a type it does not know, so a stale tab does not break on a list. A server rolled back to a version without this change refuses new `todo` elements with `invalid_element`; stored lists stay in the database and show again when the version returns.

## Open Questions

None that change the specs. The exact look (spacing, the colour of the progress) is settled in the implementation with the existing sticky-note style.
