# Design

## Context

See proposal.md for the why. What shapes the approach:

- **Elements are flat and independent.** The board is a set of elements (`model.ts`), each stored by the server as its own JSON row with its own version, and shared one by one over the live connection (`sync.ts`). Two people changing two different elements never conflict; two people changing the same element do, last write wins.
- **Steps.** All changes of one action are written between `store.begin()` and `store.commit()` and become one undo entry; undo restores each element of the step unless someone else deleted it meanwhile (`store.ts`).
- **References between elements already exist** and are kept loose: a line end names the element it is attached to, and since #88 a pen stroke names the sticky note it belongs to (`PenData.note`). The server checks the shape of the id but not that the element exists, because a deletion and a new reference can cross. Duplicating remaps the ids (`actions.ts`, `duplicateSelection`); copying a whole board keeps ids (`BoardCopies.java`), so references survive.
- **Keys.** Tab moves the keyboard focus from element to element, Enter edits the selected text, the arrow keys nudge, Space toggles the selection of the focused element (`keys.ts`). Mind maps need Tab, Enter and the arrow keys for themselves while a topic is selected.
- **Parallel work.** #69 adds a to-do list element and #72 a parking lot for cursors. Both touch `model.ts`, `ElementCheck.java`, `ElementView.tsx` and the toolbar; no database migration is planned here, so there is no clash over migration numbers.

## Goals / Non-Goals

**Goals:**

- A map that two people can grow at the same time without losing each other's topics.
- Reuse of everything elements already get: selection, undo, sync, docking of arrows, export, preview, reading out.
- A layout that is deterministic, so that every browser computes the same positions from the same tree.

**Non-Goals:**

- Other layouts (one-sided, org chart, free placement of topics inside a map).
- Text import or export of maps (outline, Markdown, OPML).
- Grouping (#7). A map is not a group, and a later group can hold a map's topics without special rules.
- Rich text, images or icons inside topics.

## Decisions

### 1. One element per topic, not one element per map

The issue leaves open whether a mind map is its own element type or a layout over notes and arrows. Three options were weighed:

| Option | For | Against |
| --- | --- | --- |
| **A. One `mindmap` element holding the whole tree** | Layout and folding trivially consistent; one row | Two people typing in different topics write the same element: last write wins and one person's text is lost. Arrows cannot dock to a single topic. Everything (hit testing, editing, selection) has to be rebuilt inside one element. |
| **B. Layout over existing notes and line elements** | No new type | Notes are squares of a fixed size with a different look; the tree would live in arrows, which people also draw freely, so it is unclear what belongs to the map. Every branch costs two elements, and lines would have to be recoloured and rerouted on every change. |
| **C. A new element type `topic`, one per topic, that names its parent** | Concurrent edits of different topics never conflict; selection, undo, sync, docking and export work per topic as for any element; the tree is explicit | A new type to add everywhere a type is listed |

**Chosen: C.** It follows the pattern of #88 (a stroke names its note): a topic names the topic it hangs from. The branch lines are **not stored**: they follow from the tree and are drawn by the board, so they can never point to the wrong topic, and colour and width need no writes.

The relation to groups (#7) stays simple: the tree already says what moves together, so a map needs no group, and a group can later contain topics like any element.

### 2. Data of a topic

```ts
interface TopicData {
  x: number; y: number; w: number; h: number  // stored like a note's box
  text: string
  parent?: string        // id of the topic it hangs from; none for the centre
  side: 'left' | 'right' // used on main topics; children inherit their main topic's side
  order: number          // position among siblings, fractional so that inserting writes one element
  folded: boolean
  color?: ShapeColor     // on the centre and main topics; deeper topics take their main topic's
}
```

- `order` is a number; a new sibling between `a` and `b` gets `(a + b) / 2`, after the last `last + 1`. Ties (two people inserting at the same place) are broken by id, so the order is the same everywhere.
- `side` is stored on every topic but only read on main topics, so that moving a branch to the other side writes only its main topic.
- Branch colours come from a fixed order of shape colours chosen for contrast (blue, orange, green, purple, red, teal, magenta, brown, …). A new main topic gets the first one no sibling has.
- `w` and `h` follow from the text (`text.ts` measuring, as free text does), with a largest width of 240 px for topics and 320 px for the centre. They are stored so that layout, hit testing and export work from the element alone.

### 3. Layout: computed by the editor, written in the same step

`mindmap.ts` holds a pure function `layout(topics) → Map<id, {x, y}>`:

1. Build the tree from `parent`; a topic whose parent is missing, or is not a topic, or that lies on a cycle (possible when two re-parentings cross), is treated as a centre. On a cycle the topic with the smallest id becomes the centre, so every browser picks the same.
2. Sort children by `order`, then id. Split main topics into right and left by `side`.
3. Bottom-up, each visible subtree gets a height: `max(topic h, sum of child subtree heights + gaps)`; folded topics count as their own box only.
4. Top-down, children are placed beside their parent at a horizontal gap (larger for main topics), stacked and centred on the parent. The centre keeps its stored position.

Whenever an editor changes a map (adds, deletes, moves, folds, or finishes a text that changes `w` or `h`), the action runs the layout for that map and `set`s every topic whose position changed, **inside the same step**. So the layout is one undo entry together with the change that caused it, and the others receive positions as ordinary element changes, gliding into place as today.

**Alternative considered:** every browser computes positions itself at drawing time and the stored `x`/`y` of non-centre topics are ignored. It would always be consistent, but every part of the board that reads geometry from the element (hit testing, docking, snapping, selection boxes, export, preview, the server-side preview) would need to go through the layout. Writing positions keeps the element the truth and the rest of the code unchanged.

### 4. Hiding folded branches

The store keeps a set of hidden ids, rebuilt with its cached order whenever elements change: every topic below a folded topic, plus lines with an end attached to a hidden topic. `all()` stays as it is (sync, undo and the server see everything), and a new `visible()` is used by drawing, hit testing, select all, keyboard focus, snapping targets, export and reading out. Hidden ids are dropped from the selection when they become hidden.

### 5. Drawing

- `ElementView` gets a case for `topic`, with three looks by depth: centre (filled, colour of the centre, text size L), main topic (rounded box outlined in its branch colour, pale fill, text size M), deeper topic (no box, text S, underlined in its branch colour). Text colour follows the existing contrast helpers.
- A new `<BranchLines>` layer in `Canvas.tsx` and in `picture.ts` draws, for each visible topic with a parent, a cubic curve from the parent's side edge to the child's facing edge (the end of the underline for deeper topics). Widths: 6 → 4 → 3 → 2 px from the centre outwards, then 2. The layer lies just below the lowest topic of the map, so that topics are above their lines.
- The fold button is a small circle on the parent's outgoing edge; folded it shows the count. It is a control of the canvas (like the docking markers), not part of the element, and is left out of exports.

### 6. Keys

In `keys.ts`, before the general handling, if exactly one topic is selected and nothing is being edited:

| Key | Action |
| --- | --- |
| Tab | add child (unfolds a folded topic) |
| Enter | add sibling below; on the centre a main topic |
| F2 | edit, text kept |
| printable character | edit with the text replaced by it |
| arrow keys | move along the tree (see the spec) instead of nudging |
| Ctrl/Cmd+/ | fold or unfold |
| Delete, Backspace | delete the branch |

Escape clears the selection, after which Tab moves the focus as before, so there is no keyboard trap. `M` chooses the tool. Inside the text editor of a topic, Tab and Enter finish the text and run the same add action as one further step; Shift+Enter is a new line.

Adding a topic and typing its text are **one step**: the add opens editing with `create` (the same mechanism a new note uses, see `startEditing` in `store.ts`), and finishing the text commits it together with the layout.

### 7. Dragging

Dragging a topic other than the centre lifts its branch: the branch follows the pointer while the rest of the map stays. On letting go:

1. over another topic not in its own branch → hang it as that topic's last child;
2. over the other side of the centre (for a main topic) → change `side`;
3. otherwise → keep the parent and set `order` from where it was let go among its siblings.

Then the layout runs, and everything is one step. Dragging the centre moves every topic of the map by the same offset (like a note's ink). Snapping applies to the centre only. Align and distribute leave topics other than the centre out; when they are the whole selection, the actions do nothing.

### 8. Duplicate and delete

`withBranches(selection)` extends a selection with the descendants of every selected topic, the counterpart of `withInk`. Delete uses it, so a branch goes as one step; arrows attached to deleted topics keep free ends as today. Duplicate remaps `parent` with the id map; a copied non-centre topic whose parent was not copied keeps its parent and gets an `order` right after its original.

### 9. Server

`ElementCheck.java` gets `case "topic" -> topic(data)`: `box(data)`, `text`, `side` one of `left`/`right`, `order` a finite number, `folded` boolean (default false), `color` optional and one of the shape colours, `parent` optional and a UUID, unchecked for existence like `PenData.note`. No migration: elements are JSON, and the `type` column is free text.

### 10. Touch

On a touch screen a selected topic shows a "+" button of 44 px on its outer side (add child) and one below it (add sibling, not on the centre), in place of the four docking markers. A long press on a topic still opens the selection menu. The fold button gets a 44 px hit area around its small circle.

## Risks / Trade-offs

- **Crossed changes leave a messy layout for a moment.** Two editors changing the same map at the same moment each write positions from their own view; the last one wins per topic and topics can overlap. → The layout is deterministic and every later change of that map writes it again in full, so the map heals with the next edit. Browsers do not correct a map on receiving a change, because several browsers doing so at once would write against each other.
- **Many writes for one change.** Adding a topic near the top of a big map moves every topic below it. → Only topics whose position actually changed are written; one step of 100 small JSON updates is in the range the board already handles for multi-selection moves.
- **Fonts differ slightly between browsers**, so `w` and `h` can differ by a pixel. → Sizes are stored with the text by the person who typed it; others never re-measure, they lay out from the stored sizes.
- **Tab is taken while a topic is selected.** People who use Tab to walk through elements will add a topic instead. → Only when exactly one topic is *selected*; walking the board with Tab reaches a topic as focus without selecting it, and Escape always gives Tab back.
- **New element type in parallel with #69.** → Changes to the shared lists (`ElementType`, `ElementCheck` switch, `ElementView`) are additive; whoever merges second resolves a small conflict.
- **Old browsers.** A browser that does not know `topic` yet (an open tab from before the update) would not draw topics. → The client update notice (`client-updates`) already asks for a reload when the version changes.

## Migration Plan

No data migration. The backend accepts the new type first in the same release as the frontend; a rollback leaves topic rows in the database, which an older server refuses to change but keeps.

## Open Questions

- The exact order of branch colours and the gaps of the layout are tuned during implementation by looking at real maps; they do not change the spec.
