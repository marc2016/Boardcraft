# Tasks

## 1. Topics in the model and on the server

- [x] 1.1 Add `TopicData` and `TopicElement` to `frontend/src/whiteboard/model.ts` (type `topic`, `parent`, `side`, `order`, `folded`, optional `color`); make topics text boxes that lines attach to (`hasText`, `isBox`, `isAttachable`), give them the shape colours in `colorsFor`, and verify with `npm run typecheck` and the model tests in `model.test.ts`
- [x] 1.2 Accept topics in `ElementCheck.java` (box, text, side, order, folded, optional colour, optional parent id unchecked for existence) and verify with new cases in `ElementCheckTests.java`: a valid topic, a centre without parent, an unknown side, a non-finite order, a parent that is not an id, unknown fields dropped
- [x] 1.3 Read topics in `sync.ts` like other elements and verify in `sync.test.ts` that a topic sent by the server arrives in the store unchanged

## 2. The tree and the layout

- [x] 2.1 Create `frontend/src/whiteboard/mindmap.ts` with the tree of a map: parent, children in order (ties by id), centre, depth, main topic and branch colour of a topic, treating a missing parent and a cycle (smallest id becomes centre) as a centre; verify with `mindmap.test.ts`
- [x] 2.2 Add `layout(topics)` as designed (sides, subtree heights, folded branches count as one box, centre stays) and verify in `mindmap.test.ts` that no two visible topics overlap for generated maps, that it is independent of the order of the input, and that folding closes the gap
- [x] 2.3 Add order and colour helpers (insert between siblings, side for a new main topic, first unused branch colour) and the moves of the arrow keys along the tree; verify with `mindmap.test.ts`
- [x] 2.4 Add the topic size from its text (largest widths 240 px and 320 px for the centre, measured with `text.ts`) and verify in `mindmap.test.ts` that a short word gives a narrow topic and a long text wraps

## 3. Drawing topics, lines and folding

- [x] 3.1 Draw topics in `ElementView.tsx` with the three looks by depth and readable text, and verify in a component test that centre, main and deeper topics render with their colours and the contrast check in `contrast.test.ts` passes for every branch colour
- [x] 3.2 Keep the set of hidden ids in `store.ts` (below folded topics, and lines attached to them), add `visible()`, use it for drawing, hit testing, select all, keyboard focus and snapping targets, drop hidden ids from the selection; verify in `store.test.ts`
- [x] 3.3 Draw branch lines in `Canvas.tsx` (curves, widths by depth, branch colours, below the topics of the map) and verify in `BoardScreen.test.tsx` that a map of three levels draws one path per non-centre visible topic with decreasing widths
- [x] 3.4 Add the fold button with the count of hidden topics (44 px hit area on touch, left out of export) and verify in `BoardScreen.test.tsx` that clicking it folds and unfolds and that the count is shown

## 4. Making and changing maps

- [x] 4.1 Add the tool "Mind map" with key `M` to `Toolbar.tsx` and `keys.ts`, placing a centre ready for typing as one step and going back to select; hidden for readers; verify in `BoardScreen.test.tsx`
- [x] 4.2 Add the actions in `actions.ts`: add child, add sibling, fold, relayout of a map writing only moved topics, each with its layout in the same step and adding together with the typed text as one step; verify in `actions.test.ts` including undo and redo of each
- [x] 4.3 Add the keys for a selected topic in `keys.ts` (Tab, Enter, F2, typing, arrows, Ctrl/Cmd+/, Delete) and Tab, Enter and Shift+Enter inside the text editor of a topic (`TextEditor.tsx`); verify in `BoardScreen.test.tsx` that a map can be typed without the mouse and that Escape gives Tab back to the focus
- [x] 4.4 Relayout after finishing a text that changes the size, and verify in `actions.test.ts` that a text over three lines moves the siblings apart in one step
- [x] 4.5 Delete and duplicate with branches (`withBranches`, parent remapped, copy after its original) and verify in `actions.test.ts`
- [x] 4.6 Drag a branch in `Canvas.tsx`: the branch follows, dropping on a topic, on the other side or among siblings; never into its own branch; dragging the centre moves the map; snapping only for the centre; align and distribute leave other topics alone; verify in `actions.test.ts` for the drop rules and in `BoardScreen.test.tsx` for a drag

## 5. Touch, reading out, export

- [x] 5.1 Show the add buttons for child and sibling (44 px) on a selected topic on touch screens instead of the docking markers, and verify in `BoardScreen.test.tsx` with a coarse pointer that tapping them adds a topic ready for typing
- [x] 5.2 Announce topics with text, level, number of children and folded in `reading.ts`, also when moving with the arrow keys; verify in `reading.test.ts`
- [x] 5.3 Export and preview with branch lines and without folded branches and canvas buttons in `picture.ts`; verify in `picture.test.ts`

## 6. Documentation and checks

- [x] 6.1 Describe mind maps in `README.md` under "Working on a board" (tool, keys, folding) and verify the keys listed there match `keys.ts`
- [x] 6.2 Run `npm run lint`, `npm run typecheck`, `npm test` in `frontend`, `./mvnw test` in `backend`, and `scripts/check-openspec-issues.sh`, and verify all pass (the backend tests that start a database need Docker and run in CI)
- [x] 6.3 Try a map in the running app with two browsers (grow, fold, drag, undo, export) and verify the behaviour of the spec, noting anything that differs (kept as the end-to-end test `frontend/e2e/mindmap.spec.ts`)

## Workflow follow-up

- Archive the change with `openspec-archive-change` and open the pull request with `Closes #46`; the user merges it.
