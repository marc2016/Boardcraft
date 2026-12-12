# Add topic buttons for mouse and trackpad

Issue: #131

## Why

With a mouse or trackpad, a selected topic of a mind map offers no visible way to add a child or a sibling. The "+" buttons appear only after touch input, and Tab and Enter are not discoverable. Marc could not add further levels to a map in Safari on a MacBook.

## What Changes

- A selected topic shows its buttons to add a child and, except on the centre, a sibling for every kind of pointer, not only after touch input.
- Each add button names its action and key in a tooltip ("Add a subtopic (Tab)", "Add a topic below (Enter)").
- With a mouse the buttons are small and discreet; touch keeps its larger buttons and 44 px reach.

## Capabilities

### New Capabilities

### Modified Capabilities

- `mind-maps`: a new requirement for the add buttons with a pointer. The requirement "Mind maps with a finger" stays as it is, because #118 modifies it in parallel.

## Impact

- `frontend/src/whiteboard/mindmapControls.ts`: `topicControls` shows the add buttons always; `touch` only sets their size.
- `frontend/src/whiteboard/Canvas.tsx`, `MindMapLayer.tsx`: the option goes, the controls get a title.
- Tests: unit test in `mindmap.test.ts` or `mindmapActions.test.ts`, e2e in `e2e/mindmap.spec.ts`.
