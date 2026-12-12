# Proposal

Issue: #118

## Why

Mind maps (#46) only grow sideways, and the app alone decides on which side: a new main topic goes to the left or right of the centre, whichever has fewer topics. The editor cannot say "put this branch on the left", short of dragging it across the centre afterwards, and no branch can grow upwards or downwards. Maps that are wider than tall fit a screen and a board badly, and people who think of a map as "the topic in the middle with ideas all around" miss the top and the bottom.

## What Changes

- **Four directions:** a main topic lies right, left, above or below the centre. Its whole branch grows in that direction: on the right and left as today, above and below as a tree whose children stand side by side, below (or above) their topic.
- **Choosing the direction:** with the centre selected, Alt+arrow key (Option+arrow key on a Mac) adds a main topic in the direction of the arrow, ready for typing. Tab and Enter on the centre keep choosing for the editor, between right and left as today.
- **On touch screens:** the selected centre shows an add button on each of its four sides instead of one; each adds a main topic in its direction. On other topics the buttons follow the direction of their branch.
- **Dragging:** a main topic let go above or below the centre moves to that side, as it moves to the left or right today; a branch dropped on the centre goes to the side of the centre it was dropped on.
- **Arrow keys, lines and fold buttons** follow the direction of a branch: in a branch above or below the centre, up and down walk towards the centre and out to the children, left and right go between siblings; lines leave the top or bottom of a topic; the fold button sits where the line leaves.
- **Server:** a topic's side may now be `up` or `down` as well as `left` or `right`. Boards made before keep their layout.

Not part of this change: turning a single branch further out in another direction than its main topic, a layout setting for a whole map (such as "everything downwards"), and moving a branch to another side with the keyboard.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mind-maps`: the layout, adding topics with the keyboard and with a finger, the arrow keys, dragging, branch lines and the server's check of topics learn the directions up and down, and the editor can choose the direction of a new main topic.

## Impact

- Frontend: `model.ts` (`TopicSide`), `mindmap.ts` (layout, sides, arrow-key moves), `mindmapActions.ts` (adding and dropping), `mindmapControls.ts` (anchors, curves, fold and add buttons), `keys.ts` (Alt+arrow keys), `MindMapLayer.tsx`, and their tests; e2e tests in `e2e/mindmap.spec.ts`.
- Backend: `ElementCheck.java` accepts the sides `up` and `down`; its test.
- No change of stored data for existing boards. A browser still on the old version shows a branch above or below as if it were on the right until it reloads.
