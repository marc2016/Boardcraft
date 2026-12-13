## Why

Issue: #243

Live reactions (#203) rise along the right edge of the screen, next to the minimap and the zoom controls, where people often miss them. Like in a video call, they should rise through the middle of the screen, where everyone looks.

## What Changes

- Live reactions start a little below the centre of the screen and rise through it, instead of along the right edge.
- The lanes fill from the middle outwards (middle, left, right, …), five of them, so that several reactions at once still stand side by side and fit a phone.
- Nothing else changes: the set, the names under the emoji, the duration, reduced motion, the limits and the server stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `live-reactions`: where a live reaction is shown.

## Impact

- Frontend only: `LiveReactions.tsx`, `liveReactions.ts` (lanes), one comment in `index.css`, the unit test and the e2e check of the lanes.
- No server change, no migration, no new texts.
