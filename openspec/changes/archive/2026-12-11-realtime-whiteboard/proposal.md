# Proposal

## Why

Boardcraft is meant to be a whiteboard that a team works on together, and so far there is no board to draw on. This change adds the board itself: the canvas, the elements, the tools and the live collaboration. It is the last step of the roadmap agreed in `project-foundation` and the one the product is named for.

This proposal collects what was decided in exploration. The points that were still open are settled below as assumptions of the author, because the owner asked for the remaining changes to be implemented without further questions.

## What Changes

**Canvas and elements** (roadmap of `project-foundation`)

- **Infinite canvas** with pan and zoom.
- **Elements**: sticky notes, shapes (rectangle, ellipse, diamond), text, freehand pen, lines and arrows that **bind to elements** and follow them.
- **Editing**: select, multi-select, move, resize, delete, duplicate, z-order.
- **Undo and redo per user.**
- **PNG export.**

**Collaboration** (roadmap of `project-foundation`)

- Changes sync **per element** with versions; the last writer wins, deletes leave tombstones.
- **Live cursors** with names and colours, **remote selections** and a **presence list** travel over the same WebSocket and are never stored.

**Board screen** (asked for by the owner and approved as a drawn layout)

- The **canvas fills the window**; everything else floats above it as islands that follow the glass-look setting and the button motion of `visual-design-and-app-shell`.
- **Top left**: the logo, which leads back to the overview, and the **board name** with a menu.
- **Top right**: **who is on the board right now**, a "Share" button and the **board settings**.
- **Bottom centre**: **one floating toolbar** with the standard tools (select, move the view, sticky note, shape, text, pen, arrow) with Material Design Icons. The user can **move the toolbar**.
- **Bottom left**: undo, redo and zoom.
- **No second permanent toolbar.** Choosing the sticky-note or the shape tool opens a small flyout above the toolbar, from which an element is dragged onto the board or placed with a click. A small bar with the actions for the selection (colour, duplicate, bring forward, delete) appears next to the selected element.
- The **background is a setting**: the drafting-board grid or a plain white surface.
- **Buttons move a little**: they lift on hover, give on press, and the chosen tool settles into place with a small bounce. Motion stops when the system asks for reduced motion.

**For the overview**

- The board produces the **preview image** that the tiles of `boards-and-sharing` show.

### Assumptions (settled by the author, not confirmed by the owner)

- **Character of the elements: precise and smooth.** Shapes and lines are drawn as clean vector graphics, in the same calm look as the rest of the app. No drawing library is added.
- **Colours.** Sticky notes come in six colours (yellow, orange, pink, purple, blue, green). Strokes, shapes and text use ink, grey, red, orange, green, blue and purple. People on a board get one of eight cursor colours, derived from their account so that it stays the same on every visit.
- The **background is set per board** and is the same for everyone, so that all members and an exported picture show the same thing. Editors and the owner can change it.
- The **toolbar snaps to the edges** of the window (bottom, left, top, right) instead of resting anywhere, so that it cannot cover content or end up outside a smaller window. The edge is remembered per browser.
- **Glass over a moving canvas**: the islands keep the blur. They are small, and the existing rules already make them opaque when the glass look is off, when the system asks for less transparency or when the browser cannot blur.
- **Not split.** The canvas is built on the synchronised store from the start; a canvas for one person first would have needed a second way to save that is thrown away afterwards. The task list is ordered so that the server part, the canvas and the collaboration can be checked one after the other.
- The preview image is made in the browser while editing and uploaded, with the same technique as the PNG export.
- The WebSocket uses the path `/ws`, which the frontend container already forwards to the server.
- Viewers see the board and the other people on it but have no editing tools.
- Shapes can carry text, like sticky notes, so that the board is useful for flow charts.
- Two people changing the same element at the same moment: the change that reaches the server last wins as a whole. Undo takes back the person's own steps and, where somebody else changed the same element in between, overwrites that change.

### Not part of this change

- Rotating elements, grouping, locking, images and other uploads, comments, templates.
- Copy and paste between boards (duplicating on a board is included).
- Following another person's view, a minimap, a history of versions.
- Running several server instances next to each other: the people on a board have to be connected to the same server.
- Duplicating a whole board (deferred here by `boards-and-sharing`) stays open.

## Capabilities

### New Capabilities

- `whiteboard-canvas`: the canvas, its elements and tools, editing, undo and redo, the background and the export.
- `whiteboard-collaboration`: how changes reach other people on the same board, how conflicts resolve, and what presence shows.
- `board-screen`: the layout of the board page: islands, toolbar, flyouts and the bar at the selection.

### Modified Capabilities

- `boards`: tiles show a preview image of the board instead of a placeholder; the page of a board is the board screen.
- `appearance`: the board screen shows the board's own background instead of the page backdrop.
- `app-shell`: the board screen is shown without the sidebar.

## Impact

- **Backend**: tables for elements with versions and tombstones, migrations, a WebSocket endpoint with access checks per board, storage for preview images.
- **Frontend**: a canvas rendering layer, the tools, the board page, client-side sync and undo history. No drawing library is added.
- **Frontend container**: `/ws` is already forwarded; time-outs for long-lived connections need checking.
- **Tests**: end-to-end tests with two browser contexts on one board.
- **README and website**: the design preview on the website is replaced by real screenshots.
- **Depends on**: `user-auth` and `boards-and-sharing`.
