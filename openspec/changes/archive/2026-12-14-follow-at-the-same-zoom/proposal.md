# Follow at the same zoom

Issue: #312

## Why

Following someone fits the whole of their view into one's own window. From a phone, following
someone at a desktop who is zoomed out on a big board, that zooms all the way out: the board
becomes unreadable. Marc chose that a follower keeps the other person's zoom.

## What Changes

- The shared view also carries the zoom it is seen at; the server passes it on when it is sensible.
- Following shows the same middle at the same zoom. A smaller screen shows less around it, a
  larger one more. A view without a zoom, from an older version of the app, is still fitted.

## Capabilities

### Modified Capabilities

- `whiteboard-collaboration`: following another person's view keeps their zoom.

## Impact

Frontend `whiteboard/store.ts` and `whiteboard/sync.ts`, the `view` message in `BoardRooms.java`,
and the two mock board servers of the tests.
