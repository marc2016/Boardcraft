# Design

## Decisions

- **A view is shared as its middle and size in board units** (`x, y, w, h`), not as pan and zoom: windows differ in size, and the follower should see at least what the followed person sees. The follower's zoom is `min(own width / w, own height / h)`, clamped to the zoom limits, and its middle is the same point.
- **Every client sends its view** whenever it changes, throttled like the cursor (at most 20 a second, the last one always). That is a few bytes per pan step and keeps the follower in step without a request. When someone starts following (`followed` with `on: true`), the followed client sends its view at once, so that a person who has not moved since the follower joined is still found.
- **Following is per connection** (one tab), like cursors; the people island lists people once per account and follows the connection it shows.
- **What ends following:** `setView` from anything but the follow itself (pan, zoom, wheel, "Show everything", window resize), "Stop", pressing the avatar again, or the followed connection leaving. The store marks views it applies itself with `{ followed: true }`.
- **No server state:** the server checks the numbers (finite, sizes positive and below 10⁷) and the target of `follow` (a connection in the same room, not the sender) and passes them on.
- **Viewers can follow and be followed**: it changes nothing on the board.

## Risks

- A follower on a much smaller screen sees the followed area smaller; text may get hard to read. They can stop and zoom in.
