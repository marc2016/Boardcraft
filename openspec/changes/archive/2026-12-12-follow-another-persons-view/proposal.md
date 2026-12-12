# Proposal

Issue: #30

## Why

In a workshop the facilitator walks through a large board, and the others lose them as soon as they scroll away. Telling everybody "look at the top right" does not scale. Following another person's view, as other whiteboards offer, keeps a group on the same part of the board without anyone sharing a screen.

## What Changes

- **Follow from the people island.** The avatars of the others become buttons "Follow <name>". Pressing one makes the own view follow that person's view: the same middle, zoomed so that everything they see fits. Pressing it again stops.
- **While following** the board shows a frame in that person's colour and a pill "Following <name>" with "Stop".
- **Following ends** when the person moves or zooms the view themselves, presses "Stop", or the followed person leaves the board.
- **The followed person learns of it** through the screen reader announcement "<name> follows your view"; nothing else changes for them.
- **Server:** two new live messages, passed on and never stored: `view` (middle and size of what a person sees, in board units) to everybody else, and `follow` turned into `followed` for the person followed, who then sends their view at once.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-collaboration`: new requirement "Following another person's view".

## Impact

- Server: `BoardRooms` (`view`, `follow`). No storage, no migration.
- Web app: `store.ts` (`views`, `following`, `followers`, `follow`, `stopFollowing`, `setView` ends following), `sync.ts`, `PeopleIsland.tsx`, `FollowFrame.tsx` (new), the test server.
