# Tasks

## 1. Data and server

- [x] 1.1 Extend `TopicSide` in `frontend/src/whiteboard/model.ts` to `left | right | up | down` and add a small direction helper (axis and sign, opposite side); `npm run typecheck` passes.
- [x] 1.2 Accept `up` and `down` in `TOPIC_SIDES` of `ElementCheck.java`; `ElementCheckTests` stores a topic with side `up` and still refuses `diagonal` (`./mvnw verify`).

## 2. Layout

- [x] 2.1 Add a unit test in `mindmap.test.ts` that pins today's positions of a map with branches on the right and left, before touching `layoutOf`; it passes on the current code.
- [x] 2.2 Make `layoutOf` work along a main and a cross axis (design decision 2) and lay out branches above and below; the pinned test from 2.1 still passes, and new tests check that children above/below stand side by side in their order, centred on their topic.
- [x] 2.3 Move vertical branches clear of the right and left branches (design decision 3); a test with tall side branches and a wide branch below asserts that no two topic boxes of the map overlap.
- [x] 2.4 Let `sideForNewMain` count only the right and left, and `childrenOnSide`/`siblingsOf` handle all four sides; tests cover a centre with main topics only above (Tab goes right).

## 3. Adding, keys and dragging

- [x] 3.1 Give `addChild` an optional direction for main topics and make Enter on a topic of a vertical branch add the sibling after it; tests in `mindmapActions.test.ts`.
- [x] 3.2 Handle Alt+arrow (Option+arrow) on the selected centre in `keys.ts` with `preventDefault`, adding a main topic in that direction as one step; nothing happens on other topics or for readers; tests in `BoardScreen.test.tsx` and `e2e/mindmap.spec.ts` press Alt and the arrow keys and checks the new topics' places and that the page did not navigate.
- [x] 3.3 Generalise `topicTowards` to the four directions (design decision 6); tests for walking a branch below the centre and for up/down from the centre.
- [x] 3.4 Decide the direction of a dropped main topic and of a branch dropped on the centre by the distance outside the centre's box (design decision 7), and reorder siblings of vertical branches by x; tests in `mindmapActions.test.ts` for a drop below the centre and one just below the right end of a wide centre (stays right).

## 4. Lines and controls

- [x] 4.1 Teach `anchor` and `branchPath` the top and bottom edges and vertical curves; unit tests for the path of a main topic below the centre and of a second-level topic above it.
- [x] 4.2 Place fold buttons beyond the outgoing edge in the branch's direction and the touch add buttons as in design decision 6, with four child buttons on a selected centre (`TopicControl` with `side`); unit tests for the controls of a selected centre and of a topic below it.
- [x] 4.3 Handle the side of a centre's child button where the touch controls are acted on (`MindMapLayer.tsx` or the canvas); a touch test in `BoardScreen.test.tsx` finds the four buttons of a selected centre, taps the lower one and finds a new main topic below it, ready for typing.

## 5. Check

- [x] 5.1 e2e in `e2e/mindmap.spec.ts`: build a map with branches in all four directions, check that nothing overlaps, and drag a main topic from the right to below the centre; screenshots look tidy (tune gaps if needed).
- [x] 5.2 Run frontend lint, typecheck, unit tests and e2e, the backend build, and `openspec validate mind-maps-in-all-directions --strict`; all pass.
- [x] 5.3 Alt+Left on the centre adds a topic and does not go back in history: the e2e (Chromium) checks the page stays; Firefox and Edge on Windows are left for a check by hand after the merge.

## Workflow follow-up

- Archive the change and open the pull request with `Closes #118`.
