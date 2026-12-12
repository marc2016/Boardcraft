# Proposal

Issue: #137

## Why

Lines and arrows carry no words today. Flow charts and diagrams need short labels on their arrows ("yes", "no", "calls", "1..n"), and on a Boardcraft board these can only be faked with a separate text that stays behind when the arrow or its elements move. Arrows got heads, styles and curves in #54; a label is the piece still missing for readable diagrams.

## What Changes

- **A label on a line.** Every line or arrow can carry a short label of up to 200 characters, one or more lines of text. A line without a label looks as it does today.
- **In the middle of the line.** The label sits at the halfway point along the line's path, centred on it, for straight, elbow and curved lines. A small background in the colour of the board hides the line behind the text. The text has the line's colour.
- **It follows.** When an end, a docked element or the form of the line changes, the label moves with the middle of the line, for everybody on the board.
- **Editing in place.** A double click on a line or its label, Enter on a selected line, a double tap on a touch screen, or "Edit label" in the menu of the selection or the bar at a selected line starts editing. Enter or a click outside ends it; Shift+Enter breaks the line; Escape ends it too. Clearing the text removes the label. One editing session is one step that can be undone.
- **Part of the line.** The label can be clicked to select the line, is drawn in the overview picture and the exported image, is read out by screen readers as part of the line's name, and is kept on duplicates. Locked lines and viewers cannot change it.
- **Stored and checked.** The server stores the label of a line and refuses one that is too long. Lines stored before have no label.

Not in this change: dragging the label along the line, labels at the ends of a line, font size or style choices for labels, rich text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: new requirements for a label on a line, editing it, how it is drawn and follows the line, and how the server checks and stores it.
- `board-touch`: the double tap that edits text also edits the label of a line.

## Impact

- Frontend: `model.ts` (`LineData.label`), `geometry.ts` (middle of a path, label box, hit test and bounds of a line), `ElementView.tsx` (drawing the label), `TextEditor.tsx` (a field for the label), `actions.ts` (typing a label), `Canvas.tsx` and `keys.ts` (double click, double tap, Enter), `SelectionBar.tsx` and `SelectionMenu.tsx` ("Edit label"), `reading.ts` (name of a line).
- Backend: `ElementCheck.line` keeps an optional `label` (string, at most 200 characters). No migration: element data is JSON.
- Tests: unit tests for geometry and actions, a backend test for the check, e2e tests for mouse and touch.
