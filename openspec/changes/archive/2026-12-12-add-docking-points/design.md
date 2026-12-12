# Design

## Context

Lines are elements of type `line` with `from` and `to`. Each end is `{x, y}` and may name an `element`. `geometry.ts` works out the two points a line is drawn between (`lineEnds`). A bound end meets the outline of its element on the way towards the centre of whatever is at the other end. Every place that needs to know where a line is relies on those two points: bounds, hitting, the line's end handles, resizing, setting ends free when an element is deleted, `ElementView`, which draws one `<line>`, and `BoardPicture`, which draws the export and the preview. The server's `ElementCheck` keeps only the fields it knows. A new field that it does not learn about is dropped before it is stored or passed on.

In `Canvas.tsx`, the select tool hits, in this order: the end handles of a selected line, the resize handles of the selection (eight at the corners and side middles, reach 9 px), and then the elements. While an end is being placed, the arrow tool already marks the element under the pointer as the target (`attach-target`). The bar at the selection sits 12 px above the selection, or below it when there is no room above.

The canvas has no hover state yet. Every pointer reaction starts with a press.

## Goals / Non-Goals

**Goals:**

- Docked ends and elbow lines are part of the line element, so sync, undo, duplicating, deleting and export work without changes of their own.
- The route of a line can be worked out from the element alone, the same way in every browser. Nothing about it is stored except the form.
- Lines stored before this change look exactly as they did.

**Non-Goals:**

- Drawing arrows with the keyboard. That was not possible before either.
- Lines that end on the element they start from.
- Hiding the markers of elements that are very small on the screen. They are drawn at a fixed distance in screen pixels and stay usable at any zoom.

## Decisions

### Two optional fields on the existing line

| Field | Values | Missing means |
| --- | --- | --- |
| `from.side`, `to.side` | `top`, `right`, `bottom`, `left` | loosely attached, or free |
| `route` | `straight`, `elbow` | `straight` |

`side` only counts on an end that names an `element`. `x, y` keep their present meaning: the last place where the end was drawn, which is used when the element is gone. The existing rule that `detachedFrom` writes a free end where the line is drawn already drops `side`, because it writes `{x, y}` only. Duplicating copies the ends and keeps `side` with them.

Alternative considered: a new element type `connector`. It would have needed its own colours, arrowheads, attaching, detaching, duplicating, checking and drawing, all of which `line` already has. Optional fields also leave every stored line valid without a migration.

### The server checks the fields and keeps them

`ElementCheck.end` checks `side` when it is present: it must be one of the four values, or the element is refused. It keeps `side` only if the end names an element. `ElementCheck.line` checks `route` the same way against its two values and always stores a value, `straight` when none was sent. Stored lines from before have no `route`, and the web app reads a missing value as `straight`. Nothing has to be migrated, because elements are stored as JSON.

### Where a line runs: one path instead of two points

`geometry.ts` gets `linePath(line, scene): Point[]`. It returns two points for a straight line and the corners of the route for an elbow line. `lineEnds` becomes the first and the last point of that path. Bounds become the union of the points. Hitting measures the distance to every segment. The end handles stay at the first and the last point. Resizing, `withEndsWhereDrawn` and `detachedFrom` keep working through `lineEnds`.

Where an end lies:

- **Docked**: the middle of that side of `boundsOf(element)`. For text the height comes from its layout. The tips of ellipses and diamonds touch their bounds at those middles, so the point always lies on the outline.
- **Loose, straight line**: as before, where the outline is crossed on the way to the other end's *aim*. The aim of a docked end is now its docking point instead of the element's centre. Without that change, a loose end would point past a docked end at the other element.
- **Loose, elbow line**: the middle of the side that faces the aim of the other end. That is the side the line from the centre to the aim crosses, which `outlinePoint` already finds. A loose elbow end then looks like a docked one whose side is picked anew whenever the elements move.
- **Free**: `x, y`.

`ElementView` gets the path as a ready SVG path string, so that its `memo` still compares plain values. It draws a `<path>` with round joins. The stroke stops short of an arrowhead along the first or the last segment, and the head points along that segment. `BoardPicture` uses the same view, so the export and the preview show elbow lines with no extra work.

### Elbow route: a few candidates, the simplest valid one wins

The route is a pure function of the two ends. Each end has a point, a direction (the outward side of a docked or loose end, none for a free end) and the bounds of its element (none for a free end).

1. A docked or loose end gets a **stub**: a point 24 board units out from the side. The route starts and ends with the stubs.
2. **Candidates** joining the two stub points with horizontal and vertical segments: the two Z-shapes through the middle between them, the two L-shapes, and four U-shapes that run beyond both elements on one side (top, right, bottom or left), 24 units past the outermost edge.
3. A candidate is **rejected** if one of its segments runs through the bounds of either element, grown by 12 units (the stubs themselves excepted), or if its first segment turns back against the stub.
4. Of the rest, the one with the **fewest bends** wins, then the **shortest**, then the first in the fixed order above. The Z-shapes come first, so that where an L-shape and a Z-shape tie, the line turns in the middle and not close to the element. Points in a row are merged.
5. If none is valid, which happens when the elements overlap, the Z-shape through the middle is used.

The distances are in board units, not screen pixels. The route then does not depend on the zoom, and the export matches the screen. Working this out for each line on each drawing costs a few dozen arithmetic steps. That is negligible at the limit of 5,000 elements.

Alternative considered: a general router on a grid (A* around all elements). It would also avoid other elements, but it is far more code, slower on large boards, and the line would jump whenever something nearby moves. The owner did not ask for routing around other elements, so the proposal lists it as not part of this change.

### Markers: a hover state in the canvas and a fixed spot outside the element

`Canvas` gets `hovered: string | null`. When no gesture is running, an editor with the select or the arrow tool and a mouse or a pen sets it on every pointer move. It is set to the topmost note, shape or text under the pointer. It is kept while the pointer stays within the element's bounds grown by the marker zone, so that the markers outside the element can be reached. It is cleared on leaving and at the start of any gesture. A touch never sets it. On touch screens the markers come from the selection.

The markers are shown for `hovered`, and for the element when it is the only one selected. They are drawn in the screen layer like the handles: circles with a radius of 5 px, 20 px outside the middle of each side, with white fill and an outline in the primary colour. The selection frame adds 3 px and a resize handle reaches 9 px, so a marker at 20 px never overlaps a handle. They are hit within 10 px. In `startSelecting`, markers are tried after the end and resize handles and before the elements. For the arrow tool they are tried before the plain `boxUnder`.

Pressing a marker starts the existing `arrow` gesture with `from = {x, y, element, side}`, and the gesture remembers that it started at a marker. As now, the line is made only once the pointer has moved more than the drag threshold. A press that is let go before that counts as a click on the marker and places a connected copy beside the element (see below). Letting go on an element selects the new arrow and leaves the select tool chosen, as the arrow tool already does.

Alternative considered: markers on the outline itself. They would sit exactly where the side resize handles are, and the select tool could not tell a resize from an arrow.

### Docking while an end is placed

`endAt` looks for the target first among the markers of nearby elements and only then for an element under the pointer. That lets an end dock even when the pointer is just outside the element, on its marker. If the pointer is within 16 px of a marker, or of the middle of a side on the outline, the end docks to that side. Otherwise it attaches loosely to the element under the pointer, or stays free. Next to `target` the canvas keeps `targetSide`. While an end is placed, the target's markers are shown, the one at `targetSide` is drawn filled and a little larger, and the target frame stays as it is. The element at the other end is still left out as a target.

For an arrow that started at a marker, a free end means a copy. While such an end is over the empty board, the canvas keeps `ghost`, the box the copy would take, and draws it as a dashed outline in the primary colour in the screen layer. Over an element, `ghost` is cleared and the usual target marking takes over.

### Connected copy

`blankCopy(element)` in `actions.ts` makes the copy. It has a new id, the highest `z`, and the same `data` with `text: ''`. For a text that keeps `w`, `size` and `color`. For a note it keeps `w`, `h` and `color`, and for a shape also `shape` and `fill`.

The copy lies with the middle of the side opposite the docking point at a point P:

- **Drag**: P is where the pointer is let go. The person chose the spot, so the copy is placed there even if it overlaps something.
- **Click**: P is the docking point plus 80 board units outwards. The copy's bounds, grown by 12, may cross a note, shape or text. If they do, it moves on by its own height plus 40 downwards (for left and right), or by its width plus 40 to the right (for top and bottom). It moves at most 20 times and is then placed where it is. A second click on the same marker therefore puts the copy below or beside the first one. This gives branches, not a pile.

`connectedCopy(store, source, side, P)` does it as one step. `startEditing(copy.id, copy)` opens the step and makes the copy. The line goes from `{element: source, side}` to `{element: copy, side: opposite}`, with the form remembered for new lines, and it is set in the same open step. After a drag the line made during the drag is used and only its end is replaced, so that it keeps its id. The copy is selected. With the arrow tool, the select tool is chosen again, as after placing any element.

`stopEditing` already removes a text that was left empty, in the same step that made it, so that nothing reaches the history. It now also removes the lines that were made in that step and are attached to the text. For that, `startEditing` takes those lines as a list of companions. Notes and shapes keep their empty text, as today.

Alternative considered: copying the text too, as duplicating does. The owner chose an empty copy, because in a flow chart the next step has a text of its own.

Alternative considered: making room by pushing other elements away. On a shared board, moving somebody else's elements as a side effect is surprising. So the copy moves instead, and only after a click.

### Form of lines: the bar, the store and the device

`SelectionBar` gets two buttons, "Straight" and "Elbow", with `aria-pressed`, shown when lines are selected. Their icons come from `@mdi/js` like the others. The action `setRoute(store, route)` sets the form of every selected line in one step and remembers it. A new module `lineRoute.ts` keeps the choice in `localStorage` under `boardcraft.board.line-route`, with the same fallbacks as `toolbarEdge.ts`. The store holds the value, and `newLine` takes it.

While the markers of the selection are shown, the bar's gap to the selection grows from 12 to 36 px. The top marker stays free, as `board-screen` requires.

## Risks / Trade-offs

- [Elbow routes look odd for some layouts, such as elements that nearly touch] → The candidate rules are covered by unit tests with fixed layouts: facing sides, sides at right angles, the same side, the other end behind its own element, a free end, and overlapping elements.
- [Markers get in the way of moving an element by its edge] → They lie outside the element. A press inside the element still moves it, and the markers only appear for editors.
- [Hover markers flicker when the pointer crosses many elements quickly] → The state only changes when the element under the pointer changes. Drawing them is cheap, because they live in the screen layer and no element view is drawn again.
- [A drag that was meant to end free now places a copy] → The outline of the copy is shown during the drag. One "Undo" removes the copy and its arrow together. A free end can still be drawn with the arrow tool, starting on the element away from its markers.
- [Many clicks on the same marker make a long column of copies] → That is the intended way to branch. Moving on stops after 20 tries, so a crowded area costs no more than that.
- [The existing end-to-end tests locate the arrow as `<line>`] → They are changed to the new `<path>` in the same task as the view.
- [A board left open from before an update sends lines without the new fields when it changes one] → The server stores them as straight and loosely attached, so at worst such a line loses its docking and its form until someone sets them again. A browser picks up the new version when the page is next loaded (`platform-runtime`). An open board is not reloaded on its own, and this change does not add that.

## Migration Plan

There is no migration of data. Delivery is the usual one: the server and the web app ship together. To roll back, deliver the previous version. Lines with `side` and `route` stay stored, the old web app ignores the fields, and they drop out the next time such a line changes.
