# Proposal

Issue: #322

## Why

In a workshop some steps work better when nobody watches who does what: writing ideas, sorting notes, voting. Today everybody sees everybody's pointer, with their name, everywhere on the board. Dot pools (#314) already hide the pointer while someone pulls an anonymous dot, but there is no place on the board where people can work without being watched. An anonymous area is such a place: whoever works inside it is not shown to the others.

## What Changes

- **New tool "Anonymous area"** (key `O`). An editor draws the area by dragging a frame on the board; a click places one of the default size. The area is a frame with a name, like a room of a breakout, and lies below everything. A blank name shows as "Anonymous area", next to an incognito mark.
- **Pointers are hidden inside.** While someone's pointer is inside an anonymous area, the others do not see it. Their app stops sending it as it enters, and shows it again with the first move outside. An app also does not draw a pointer that lies inside an area, so pointers of older apps stay hidden too.
- **Selections are hidden inside.** Who selected an element that lies in an anonymous area is not shown to the others, as for anonymous dots.
- **Like a room otherwise.** An area is moved by its name or its edge and takes what lies in it along, is resized, renamed, recoloured, copied, deleted and locked like a room. Anonymous areas are not rooms of a breakout.
- **Checked by the server.** A room may now carry `anonymous: true`; the server keeps it, and knows nothing else new.

## Capabilities

### New Capabilities

- `anonymous-areas`: drawing an anonymous area, what it looks like, hiding pointers and selections inside it, and how it differs from a breakout room.

### Modified Capabilities

None.

## Impact

- Frontend `frontend/src/whiteboard/`: `RoomData.anonymous`; a new module `anonymousAreas.ts`; the tool, its key and drawing it in `Canvas.tsx`; the mark and default name in `ElementView.tsx`; hiding the pointer and the selection in `sync.ts`; not drawing hidden pointers in `RemoteCursors.tsx`; rooms of a breakout leave anonymous areas out; texts in all eight languages.
- Backend: `ElementCheck.room` keeps `anonymous`. No database migration.
- Tests: `ElementCheckTests`, component tests for drawing an area, the hidden pointer and selection, and an end-to-end test with two people.
