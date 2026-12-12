# Design

## Context

`Canvas.tsx` runs every pointer gesture as a small state machine (`Gesture`). A `move` remembers the selected elements at the start (`originals`) and sets `moved(original, dx, dy)` for each of them on every pointer move. A `resize` remembers the selection's box at the start (`from`) and turns the pointer into a new box with `dragged(from, handle, point)`, which `resized` applies to every element. A `shape` builds its box from the start point and the pointer with `boxFrom`. A click with the note or text tool places the element at the pointer through `placeNote` and `newText`, and a drop from the flyout goes through `placeNote` and `placeShape`, which centre the element on the given point. The marquee is local React state of the canvas, drawn in screen coordinates (`store.boxToScreen`) above the elements. `boundsOf(element, scene)` gives the box of any element; a text's height comes from its layout.

The grid is drawn in `Background` with fine lines every 24 board units and strong lines every 120. The fine lines are left out below 40 % zoom. Choices that the device remembers live in small modules such as `lineRoute.ts` (read once into the store, written on change, with `localStorage` failures ignored). The canvas suppresses the browser's context menu (`onContextMenu` → `preventDefault`). `useBoardKeys` leaves keys alone that come from inputs, dialogs and menus, and returns early when Alt is held. Every change to elements is made inside a step (`store.run`, or `begin`/`commit`), and one step is one undo.

## Goals / Non-Goals

**Goals:**

- Snapping is one pure function from "box being dragged, which edges move, neighbours, settings, zoom" to "corrected box and guide lines". The canvas only feeds it and draws the result, so the rules can be unit-tested without a browser.
- Snapping changes only the numbers a gesture writes. Steps, sync, undo and the server stay as they are.
- Aligning and distributing are actions like `bringToFront`: one step each, available to the context menu and to tests.

**Non-Goals:**

- Fast lookup structures for neighbours. Only elements in the window count, and a board holds at most 5,000 elements, so a linear pass per pointer move is enough.
- Snapping text width to text content, or keeping proportions while resizing. Neither exists today.

## Decisions

### A pure snapping module

`snapping.ts` exports:

- `snapTargets(elements, exclude, viewBox, scene)`: for each note, shape, text and pen stroke that is not excluded and intersects the window, its box with `xs = [left, centre, right]` and `ys = [top, centre, bottom]`. It is worked out once when a gesture starts, because the neighbours do not move during it.
- `snapBox(box, moving, targets, options)` → `{ box, guides }`. `moving` names the edges that follow the pointer: `{ x: ['left', 'centre', 'right'], y: [...] }` for a move, only the dragged edges for a resize, and both corners for a shape being drawn. `options` holds `grid: boolean`, `elements: boolean` and `tolerance`, which is 8 screen pixels divided by the zoom.
  - **Elements first:** on each axis, the candidate with the smallest distance between one of the box's moving lines and one of a target's lines within `tolerance` wins. A tie goes to the target nearest to the box. The box is corrected by that distance, by shifting it for a move or by moving the dragged edge for a resize.
  - **Grid otherwise:** on an axis where no element matched, and if `grid` is on, the leading moving line (left/top for a move, the dragged edge for a resize) is rounded to the nearest multiple of 24. There is no tolerance: grid snapping quantises.
  - **Guides:** for each axis that matched an element, one segment along the matched line. It runs from the nearer side of the corrected box to the far side of the farthest target that has the same line (within 0.5 units), so that several neighbours on one line give one guide.
- `snapPoint(point, options, targets)`: the same rules for a single point. It is used for the corners of a shape being drawn, and for the top left corner when something is placed.

Alternative considered: snapping the pointer instead of the box. It is simpler, but a box does not snap with its far edge or its centre, and those are what the user wants to line up.

### The canvas feeds the module

- **move:** at the drag threshold, besides `originals`, the gesture remembers `startBox = union(boundsOf(originals))` and the targets, excluding the selection and every line. On each pointer move, `snapBox({ ...startBox shifted by the raw dx, dy }, all lines moving, …)` gives the corrected box. The element is moved by `corrected.x - startBox.x`, rounded as today.
- **resize:** before `dragged`, the moving edges of the handle are snapped. For an east handle, the right edge `point.x` is snapped on x. A corner handle snaps both of its edges. A text has only east and west handles and snaps only on x. `MIN_SIZE` still applies after snapping.
- **shape:** the start point is snapped once when the drag begins, and the current point on every move. Both go through `snapPoint`, so a drawn rectangle spans grid crossings or lines up with neighbours.
- **placing:** `placeNote`, `placeShape` and `newText` get an optional `snap(box) → box` from the canvas or the toolbar. It applies the grid to the top left corner (`snapPoint`, elements off), so a click or a drop lands on the grid. The functions stay usable without snapping, which keeps the existing tests working.
- **Alt:** every pointer move reads `event.altKey`. While it is held, `options` are passed with `grid` and `elements` both off, and no guides are drawn. The switches are not touched.
- **Grid only with the grid:** `options.grid = store.snapToGrid && store.background === 'grid'`.

The guides live in local state (`setGuides`), like the marquee. They are drawn in screen coordinates above the elements and below the selection frame and the handles, as `<line>`s 1 px wide with `stroke: var(--snap-guide)`, a new token. It is the app's primary colour at 85 %, which stands out from the board by at least 3:1 even where it lies on a strong grid line, clearly visible on the grid but quieter than the selection frame. Guides are cleared on pointer up and pointer cancel, when a second finger starts pinching, and whenever a gesture ends. Others see no guides, because guides never enter the store or the connection.

### Switches remembered on the device

`snapping.ts` also reads and writes `boardcraft.board.snap-grid` and `boardcraft.board.snap-elements` in `localStorage`, with `'on'` or `'off'` as values and on when nothing is stored or storage fails, following the pattern of `lineRoute.ts`. The store holds `snapToGrid` and `snapToElements` and has `setSnapToGrid` and `setSnapToElements`, which notify and write. Keeping both keys per device rather than per board matches the request: each person decides for themselves.

### The "Snapping" button in the board island

The button sits in `BoardIsland` after the name menu, editors only. It uses `mdiMagnet`, and `mdiMagnetOn` while at least one switch is on. It is a `DropdownMenuTrigger` with the name "Snapping". Since the icon alone shows whether snapping is on, the button is described by a hidden line that says it in words: "Snaps to the grid and to elements", "Snaps to the grid only", "Snaps to elements only" or "Off". The menu holds two `DropdownMenuCheckboxItem`s, "Snap to grid" and "Snap to elements", which do not close the menu when chosen (`onSelect` → `preventDefault`), so both can be set in one go. On a board with the plain background, a muted line under "Snap to grid" says "This board shows no grid." The island's `max-w` classes stay, and the name keeps `truncate`. The button is `shrink-0`, so the name gives way first. `components/ui/dropdown-menu.tsx` has no checkbox item yet. `DropdownMenuCheckboxItem` is added there, in the style of the existing `DropdownMenuRadioItem`.

Alternative considered: two toggle buttons directly in the island. The owner chose one button with a menu, which also keeps the island narrow on phones.

### The context menu: a controlled dropdown at a point

`SelectionMenu.tsx` renders a `DropdownMenu` with `open` controlled by the canvas. Its trigger is an invisible 1 × 1 px anchor (`DropdownMenuTrigger asChild` on a `<span>`), placed absolutely at the screen point where the menu was asked for. `onOpenChange(false)` closes it, and Radix gives the focus back to the anchor, which then passes it on to the board surface.

Three ways open it, all through `openMenu(point)` in the canvas:

- **Right click:** `onContextMenu` keeps preventing the browser's menu. With the select tool and for editors, it hit-tests the point with the same order as a press: on a selected element it keeps the selection, on another element it selects that one alone, and on the empty board it clears the selection and opens nothing. A right press (`button === 2`) does not start a gesture.
- **Long press:** on a touch press that would start a `move` or a `click`, a 500 ms timer starts. If the finger stays within the drag threshold, the timer cancels the gesture (`store.cancel()`), selects as for a right click and opens the menu at the finger. Moving, lifting the finger or a second finger clears the timer. Android's own `contextmenu` from a long press is ignored while that timer runs, so the menu does not open twice.
- **Keyboard:** the board's description for screen readers names Control or Command with A and Shift+F10. `useBoardKeys` handles `ContextMenu` and Shift+F10 when the focus is on the board and something is selected. It opens the menu at the centre of the selection's box on screen, clamped into the window.

Items: "Duplicate", "Bring to front" and "Send to back", then, with two or more participating elements, a group with the six alignments and a group with the two distributions (disabled below three), and finally "Delete". Each has an icon from `@mdi/js` (`mdiAlignHorizontalLeft`, `mdiAlignHorizontalCenter`, `mdiAlignHorizontalRight`, `mdiAlignVerticalTop`, `mdiAlignVerticalCenter`, `mdiAlignVerticalBottom`, `mdiDistributeHorizontalCenter`, `mdiDistributeVerticalCenter`), and the keys that already exist (⌘D / Ctrl+D for "Duplicate", Delete) are shown at the right with a new `DropdownMenuShortcut` in `dropdown-menu.tsx`. Choosing an item runs the action and closes the menu. The selection stays.

Alternative considered: Radix `ContextMenu`. It opens only from a real `contextmenu` event and cannot be opened from code, so the keyboard path would have to fake an event. Its built-in long press would also compete with the canvas's own touch gestures. A controlled dropdown at an anchor uses the menu component the app already has and puts all three ways in one place.

### Aligning and distributing as actions

`actions.ts` gets `alignSelection(store, edge)` with `edge` one of `left | centerX | right | top | centerY | bottom`, and `distributeSelection(store, axis)` with `axis` `x | y`.

- **Participating elements:** the selected elements, without lines that have an attached end (`from.element` or `to.element`). Those follow their elements. The rest keep their bounds from `boundsOf`.
- **Align:** the target value comes from the union of the participating bounds (min left, centre, max right, and the same for y). Each element is moved by `moved(element, dx, 0)` or `moved(element, 0, dy)`, rounded to whole units, inside one `store.run`.
- **Distribute:** with fewer than three participating elements nothing happens. Otherwise they are sorted by their centre on the axis (ties by id, the same in every browser), the first and the last keep their place, and `gap = (span − Σ sizes) / (n − 1)` with `span = last.end − first.start`. Each middle element moves to `previous.end + gap`. Positions are rounded, so gaps differ by at most one unit, and `gap` may be negative when the elements overlap.

The context menu counts participating elements the same way (an exported `participants(selection)`), so it offers alignment only when the actions would do something.

## Risks / Trade-offs

- **[Grid snapping moves elements that were off the grid]** An element placed before this change jumps onto the grid at the first drag. → This is expected behaviour for snap to grid. Alt or the switch avoids it.
- **[Alt-drag taken by the window manager on some Linux desktops]** Some desktops move windows with Alt+drag, so the browser never sees the drag. → The switches in the menu are the reliable way. Alt is only a shortcut.
- **[Long press competes with moving]** A slow start of a drag could open the menu. → The timer only fires while the finger stays within the drag threshold, as a click does, and is cleared on the first move beyond it.
- **[Snapping on a large board]** Thousands of elements in the window would make each pointer move scan them all. → Targets are collected once per gesture, the per-move work is comparing at most six lines per target, and the 5,000-element limit bounds it. A grid index can follow if it is ever measured to matter.
- **[Tolerance at extreme zoom]** At 10 % zoom, 8 screen pixels are 80 board units, so elements catch from far away. → That matches what the user sees on the screen. Alt turns it off for one drag.

## Migration Plan

Only the web app changes. Nothing is stored on the server, and the two `localStorage` keys start empty, which means on. Rolling back removes the feature, and the stored keys are ignored.
