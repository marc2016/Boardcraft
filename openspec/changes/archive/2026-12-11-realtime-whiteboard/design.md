# Design

## Context

`boards-and-sharing` left the page of a board as a placeholder at `/b/<id>` inside the shell, with membership as the only source of access (`BoardAccess.require`). The frontend container already forwards `/ws` to the server, and the security configuration already demands a signed-in user for `/ws/**`. The server is one Spring Boot process with PostgreSQL; the web app is React with hand-written components, tested with Vitest and with Playwright against a mocked API.

Decided earlier with the owner: changes sync per element, the last writer wins, deletes leave tombstones; cursors and presence are never stored; arrows bind to elements; viewers only watch.

## Goals / Non-Goals

**Goals**

- A board that several people draw on at once, with what they need for notes, flow charts and sketches.
- The server understands the elements: it checks them, stores them one by one and decides the order of changes.
- A person on a bad connection keeps working and catches up when the connection is back.
- No new runtime dependency in the web app and one starter (`spring-boot-starter-websocket`) on the server.

**Non-Goals**

- Merging two people's typing inside the same text. One of them wins.
- Several server instances. Rooms live in the memory of one process.
- A history of versions, rotation, groups, images.

## Decisions

### Elements are rendered as SVG by React

The canvas is one `<svg>` with a group that carries pan and zoom; each element is a memoised React component. Hit testing, focus, the selection handles and the end-to-end tests then work with ordinary DOM means, and the export can serialise the same markup. A `<canvas>` with a scene graph of its own would scale further but needs hit testing, text layout and accessibility rebuilt by hand. A board is expected to hold hundreds of elements, not tens of thousands; the server refuses more than 5,000 per board.

Text is laid out by the app (word wrap measured with a 2D canvas context) and drawn as `<text>` lines, not as HTML in `<foreignObject>`: only that survives the export to an image in every browser. While a text is edited, a `<textarea>` lies over the element.

### Element model

Every element has an `id` (UUID, made by the client), a `type`, a number `z` for the order and `data`:

| Type | Data |
| --- | --- |
| `note` | `x, y, w, h`, `color` (one of six), `text` |
| `shape` | `x, y, w, h`, `shape` (`rectangle`, `ellipse`, `diamond`), `color`, `fill` (boolean), `text` |
| `text` | `x, y, w`, `color`, `size` (`s`, `m`, `l`), `text`; the height follows from the text |
| `pen` | `points` (flat list of numbers), `color`, `width` |
| `line` | `from`, `to` (each `{x, y}` and optionally `element`), `color`, `width`, `startHead`, `endHead` |

An end of a line that names an `element` is bound: every browser computes where the line meets the outline of that element, aiming at the centre of whatever is at the other end. `x, y` of a bound end hold its last free position. When the bound element is deleted, the deleting browser writes the lines in the same step with the end set free at the place it was drawn; if the element is missing for any other reason the stored position is used. Nothing has to be recomputed on the server.

Bringing to the front sets `z` above the highest in use, sending to the back below the lowest.

### Sync: whole elements, the server's order decides

One WebSocket per open board: `/ws/boards/<id>`. Messages are JSON.

| From the browser | Meaning |
| --- | --- |
| `put` `{seq, elements: [{id, type, z, data, restore?}]}` | create or replace elements |
| `delete` `{seq, ids}` | delete elements |
| `cursor` `{x, y}`, `selection` `{ids}` | presence, not stored |
| `ping` | keeps the connection open through proxies |

| From the server | Meaning |
| --- | --- |
| `init` | the person's role and colour, name and background of the board, all elements, everybody present |
| `elements` `{by, seq, elements: [{id, type, z, data, version, deleted}]}` | what changed, to everybody including the sender |
| `joined`, `left`, `cursor`, `selection` | presence |
| `board` `{name, background}`, `role` `{role}` | the board or the person's role changed |
| `refused` `{seq, code}` | a change was not accepted |

The server handles the messages of one board one after the other: it writes the elements with `version + 1` and sends them out in that order. That order is the truth. A browser applies an incoming element when its version is higher than the one it has, with one exception: while it has changes of its own for that element under way (sent and not yet echoed, or still being dragged), it keeps its own picture. Its change reaches the server later and wins there, so everybody ends with the same state without the element jumping back and forth under the pointer.

A deleted element keeps its row with `deleted = true`. A `put` for it is ignored unless it carries `restore`, which only undo sends. A change that was under way when somebody else deleted the element therefore cannot bring it back.

Alternative considered: sending single properties instead of whole elements, so that one person can recolour what another moves. It needs a merge rule per property on the server and in the undo history. The owner chose "per element, last writer wins" knowingly.

### Rooms in memory, access checked again and again

`BoardRooms` holds the connections per board. Access is checked at the handshake with `BoardAccess.require` (viewer or more; not a member means 404, not signed in 401) and the `Origin` header must be the instance's own address. The role decides what a connection may send: a viewer's `put` and `delete` are refused.

Access can end while a connection is open. Removing a member, changing a role, moving a board to the trash and renaming it publish an event that the room acts on at once. In addition every connection is re-checked once a minute against the session store and the membership, which also covers signing out, an expired session and a deleted account without wiring each of them to the rooms.

Rooms live in one process. With several server instances people on the same board would not see each other; that is stated as a limit rather than solved with a message broker.

### What is stored, and how often

`board_elements (board_id, id, type, z, data jsonb, version, deleted, updated_by, updated_at)`. Every accepted `put` and `delete` is written before it is sent out. Browsers send at most about 20 changes a second while dragging; the board's "last worked on" is updated at most once in 30 seconds per person.

The server checks every element before storing it: known type, the fields of that type with finite numbers and known colour names, text up to 10,000 characters, a pen stroke up to 5,000 points, at most 5,000 live elements per board. A message is at most 512 KiB.

### The browser keeps working without a connection

Changes go into an outbox and are applied to the screen at once. The outbox is sent in order and an entry leaves it when the server's echo with its `seq` arrives. When the connection drops, the board says so and tries again with growing pauses; after `init` it takes the server's elements, puts its own unsent changes on top and sends them again. Sending twice is harmless because a `put` replaces the whole element.

### Undo and redo are per person and local

Every step a person takes records the elements it touched before and after. Undo writes the "before" state as a new change (deleting what the step created, restoring what it deleted); redo writes "after". The history holds 100 steps and ends with the page. If somebody else changed the same element in between, undo overwrites that change; this follows from "the last writer wins" and is stated in the proposal.

### Presence

The colour of a person is one of eight, chosen from the account id; if somebody present already has it, the next free one is taken. Cursors are sent at most 20 times a second in board coordinates and shown with the name. A cursor that has not moved for 10 seconds fades; it disappears when the connection closes. The presence island shows one avatar per person, however many tabs they have open.

### Board screen

The route `/b/<id>` leaves the shell: the canvas fills the window and four islands float above it, built from the existing `surface` and `pressable` utilities so that the glass setting and the button motion apply without new rules.

- Top left: the logo as a link to the overview, the board's name with a menu (rename, background, export as image, board settings).
- Top right: who is present, "Share", and the connection state when it is not connected.
- Bottom left: undo, redo, zoom out, the zoom level (activating it returns to 100 %), zoom in.
- The toolbar: select, move the view, sticky note, shape, text, pen, arrow. It is dragged by a handle and snaps to the nearest of the four edges; the edge is kept in `localStorage`. Viewers get select and move only.

Choosing the note or the shape tool opens a flyout next to the toolbar with the six colours or the three shapes. A click on the board then places the element; dragging from the flyout onto the board places it where it is dropped. The bar at the selection offers colour, duplicate, bring to front, send to back and delete.

Keyboard: `V H N S T P A` choose the tools, `Delete` deletes, `Ctrl/⌘+Z` and `Shift+Ctrl/⌘+Z` undo and redo, `Ctrl/⌘+D` duplicates, the arrow keys move the selection, `Enter` edits the text of the selected element, `Escape` returns to the select tool. Every control on the islands is a button with a name and reachable with Tab; the canvas itself is one focusable region with a description. Working on elements needs a pointer; this limit is accepted for the first version.

On a narrow screen the islands shrink (the name is cut off, the presence island shows fewer avatars) and the toolbar stays at the bottom.

Decided while building, by the author:

- The islands use the denser `surface-raised` value of the glass look, the one made for surfaces that lie over content. With the plain `surface` value a dark element under an island pushed its text below 4.5:1.
- The toolbar at the top edge lies below the two corner islands, not between them: on a window of medium width the three would meet.
- In a window narrower than 1024 px with the toolbar at the bottom, the history and zoom island lies below the board's island at the top left. Raised just above the toolbar it was covered by the flyouts, which a browser test found.
- On a narrow screen the connection state is a sign with the accessible name "Reconnecting…" instead of the words, which would reach over the board's name.
- While the connection is lost, the others, their pointers and their selections are not shown: nobody knows where they are. The list of people shows the person alone until the board is connected again.
- The first look at a board keeps 96 px free above and below for the islands, but at the sides only 6 % of the width (at most 96 px), so that a phone shows the board larger.
- The bar at the selection also offers "Filled" for shapes, "Arrowhead" for lines and "Text size" for texts. Without them a shape could not be filled and a line could not lose its head at all.

### Background, export and preview

`boards.background` is `grid` or `plain`. It is changed with `PATCH /api/boards/<id>` (editor or more) and reaches open boards through the room.

Export and preview use one function: it builds a standalone SVG of the elements (with the app's typeface embedded as a data URL, so that the picture does not depend on the page), draws it into a canvas and reads a PNG. The export covers all elements with a margin at twice the size and is downloaded under the board's name. The preview is 640 × 400, made five seconds after the person's last change and when they leave the board, and sent with `PUT /api/boards/<id>/preview` (editor or more, PNG only, at most 512 KiB). It is stored in `board_previews` and delivered by `GET /api/boards/<id>/preview` to members; the overview carries `previewVersion` so that a tile asks for a new picture only when there is one. The picture made on leaving arrives after the overview has loaded its list; the web app announces a stored preview inside the page and the overview loads the list again.

## API

| Request | Who | Effect |
| --- | --- | --- |
| `GET /ws/boards/<id>` (WebSocket) | member | the live connection described above |
| `PATCH /api/boards/<id>` `{name?, background?}` | editor | renames, sets the background |
| `PUT /api/boards/<id>/preview` (`image/png`) | editor | stores the preview image |
| `GET /api/boards/<id>/preview` | member | the preview image, 404 when there is none |

Board answers gain `background` and `previewVersion`.

## Risks / Trade-offs

- **Every change is a database write.** Fine for teams on one board; a board with many people dragging at once produces a few hundred small writes a second. → Changes are throttled in the browser; batching writes on the server is possible later without changing the protocol.
- **SVG with thousands of elements gets slow.** → The limit of 5,000 elements, memoised elements, and pan and zoom as one transform.
- **Undo can overwrite somebody else's change to the same element.** → Accepted and documented; avoiding it needs per-property changes.
- **Blur behind islands while the canvas moves costs frames on weak devices.** → The islands are small; people can switch the glass look off, and the system preference does it for them.
- **A connection outlives a session by up to a minute.** → The periodic re-check; role changes and removals act at once.
- **The preview is made by a browser and could be any picture.** → Only editors can upload, only members can see it, it is checked to be a PNG of limited size and delivered with `nosniff`.

## Migration Plan

Migration `V4` adds `board_elements`, `board_previews` and `boards.background` (default `grid`). Existing boards are empty and keep the placeholder preview until somebody draws on them. Rolling back means deploying the previous images; the new tables are ignored by them.

## Open Questions

None that block the implementation. The assumptions in the proposal are the author's and can be revisited by the owner.
