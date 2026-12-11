# Tasks

## 1. Server: elements and the live connection

- [x] 1.1 Migration `V4`: `board_elements`, `board_previews`, `boards.background`; `DatabaseMigrationTests` knows version 4. Done when `./mvnw verify` applies it to an empty and to an existing database.
- [x] 1.2 `ElementCheck`: validates an element per type (fields, finite numbers, colours, limits). Done when unit tests cover every type and every reason for refusal.
- [x] 1.3 `BoardElements`: load the live elements of a board, put (insert or replace with `version + 1`, ignore tombstones unless restoring), delete (tombstone), count for the limit. Done when tests cover versions, tombstones and restoring.
- [x] 1.4 WebSocket endpoint `/ws/boards/<id>` with handshake checks (session, membership, origin) and `BoardRooms`: `init`, `put`, `delete`, echo with `seq`, refusals, one message after the other per board, role per connection. Done when integration tests with real WebSocket clients cover two members seeing each other's changes, a viewer being refused, a stranger, no session and a foreign origin.
- [x] 1.5 Presence: colours, `joined`, `left`, `cursor`, `selection`, `ping`. Done when tests show that presence reaches the others and nothing of it is stored.
- [x] 1.6 Access while connected: events from removing a member, changing a role, trash and rename; re-check once a minute against session and membership. Done when tests show a removed member's connection closing and a role change arriving.
- [x] 1.7 Background and preview: `PATCH /api/boards/<id>` with `background`, `PUT` and `GET /api/boards/<id>/preview`, `background` and `previewVersion` in board answers, "last worked on" from element changes. Done when tests cover roles, the PNG check, the size limit and the broadcast.

## 2. Web app: model and sync

- [ ] 2.1 Element model, colours, geometry (bounds, hit test, moving, resizing, where a line meets an outline) and text wrapping, with unit tests.
- [ ] 2.2 Board store: elements, selection, view, tool, history with undo and redo, as plain TypeScript with unit tests.
- [ ] 2.3 Connection and sync: WebSocket client with reconnect and ping, outbox with `seq`, applying remote elements, keeping one's own gesture, re-sending after `init`. Done when unit tests with a fake server cover convergence, tombstones and reconnecting.

## 3. Web app: canvas

- [ ] 3.1 Rendering of all element types as SVG, the background, pan and zoom (wheel, pinch, space, move tool).
- [ ] 3.2 Tools: select with frame and Shift, move, resize with handles, sticky note, shape, text, pen, arrow with binding and re-attaching; text editing in place.
- [ ] 3.3 Actions and keys: delete, duplicate, order, colour, arrow keys, tool keys, undo and redo. Done when component tests cover creating, moving, undoing and a viewer who cannot change anything.

## 4. Web app: board screen

- [ ] 4.1 The route `/b/<id>` outside the shell, loading and "Board not found", the four islands, the board menu (rename, background, export, settings), "Share".
- [ ] 4.2 Toolbar with flyouts, dragging from a flyout, snapping to the edges with the choice kept; the bar at the selection; history and zoom island.
- [ ] 4.3 Presence: list of people, pointers with names, remote selections, "Reconnecting…", reaction to `role` and to the end of access.
- [ ] 4.4 Export as PNG and the preview: standalone SVG with the embedded typeface, upload after changes and on leaving; tiles show the preview.

## 5. Tests in a real browser

- [ ] 5.1 A fake board server for the end-to-end tests (WebSocket route) that keeps elements and relays between pages. Tests of the board screen: layout, islands in both appearances, toolbar snapping, flyouts, creating each element type, arrows following, undo, export download, viewer.
- [ ] 5.2 Two browser contexts on one board: changes, pointers, selections, presence list, reconnecting.
- [ ] 5.3 Contrast, keyboard and narrow-screen tests for the board screen; the existing tests of the board page adapted.

## 6. Delivery

- [ ] 6.1 Frontend container: time-outs of the forwarded WebSocket checked and set; smoke test: the connection is refused without a session and opens with one through the frontend.
- [ ] 6.2 README and website: status, features, roadmap complete, real pictures of the board replace the design preview (`npm run screenshots`).
- [ ] 6.3 Final run of all checks and a walk in real browsers against the running server with two accounts: draw together, see pointers, delete and undo, change a role while connected, lose and regain the connection. Result noted here.
