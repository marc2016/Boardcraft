# Design

## Context

Every element has a number `z`; higher lies on top. The app offers "Bring to front" (the selection gets `top + index`, in its board order) and "Send to back" (`bottom - n + 1 + index`), and skips locked elements, although the server would take a new `z` for them. There is no "one step forward".

"Duplicate" (`duplicateSelection`) copies the selection 24 to the right and down with new ids and: takes the ink of a note along; joins lines between copied elements to the copies and leaves other ends where they point; makes copies unlocked; gives copied groups new group ids; copies a topic with its branch (a centre becomes a new map, another topic a sibling below the original); keeps a note in its table cell behind the original; and names the original of each note in `copyOf`, so that the server copies its reactions. All of this runs in the browser.

`create_elements` sets `z` above everything, and `update_elements` cannot set `z`.

## Goals / Non-Goals

Goals: the two layer actions and Duplicate of the app as tools, with the same result as in the app.

Non-goals: single steps forward and backward, which the app does not have; copies to another board (#343); copying comments (the app does not copy them either).

## Decisions

### 1. `order_elements`

`{ids, to}` with `front` or `back`, up to 200 elements. The named elements are taken in their board order and get the `z` values the app would give them. Locked elements are skipped and named in the result, as the app skips them. Notes in a table and topics of a map can be named like any element. The puts go through `BoardRooms.apply`.

A tool that sets `z` to a number, or places an element "above element X", was considered and left out: two actions cover what people ask for ("put the frame behind the notes" is `back` for the frame), and free numbers invite the model to break the order of a whole board.

### 2. `duplicate_elements`

`{ids, copies?: 1..20, dx?, dy?}`; at most 200 new elements per call in all. Copy number `k` lies `k * dx`, `k * dy` from the original; without `dx` and `dy` the offset is 24, 24 as in the app. The result lists the copies with the id of their original, in the order of `ids`.

`ElementCopies.originals(everything, ids)` and `ElementCopies.of(originals, everything, number, copies, dx, dy)` holds the rules, written from `duplicateSelection` and tested against cases that mirror its tests:

- ink of a copied note is copied and points to the copy;
- a line end on a copied element points to the copy, other ends stay;
- `locked` is removed; a group gets a new id per copy; a stack stays a stack of the copies;
- a topic brings its branch; a copied centre is a new map, another topic becomes the next sibling of its original, and the map is laid out with `MindMapLayout` (#338);
- a note in a table cell leaves the cell when it is copied alone, as in the app; a copied table brings its notes into the copy's cells;
- every other kind is copied with its data as the app copies it; what lives beside the element (a running timer, votes, sliders, guest notes) is not copied;
- an image or video is copied as an element that shows the same stored file of the board;
- notes carry `copyOf`, so that reactions follow as in the app.

### 3. Order of building

`ElementCopies` needs the layouts of #338 for topics and table cells. If this change is built first, copies of topics and of notes in cells are refused with a message, and the task that lifts this moves to #338.

### 4. Instructions and panel

The instructions say: to repeat something that exists, duplicate it and change the copies; send a shape that frames other elements to the back. Step lines: "<n> elements brought to the front", "<n> elements sent to the back", "<n> elements copied".

## Risks / Trade-offs

- A second place that knows how to copy. The rules are few and tested; the frontend keeps its own because it must work offline of the server's answer.
- `copies: 20` of a large selection could flood a board: capped at 200 new elements per call and by the board's element limit.

## Open Questions

None.
