# Proposal

Issue: #43

## Why

The pen always draws a thin black line: a new stroke gets the colour `ink` and the fixed width of 3. Anything else needs a second step through the bar at the selection, and the width cannot be changed at all. Sticky notes and shapes already show their choices in a flyout next to the toolbar before they are placed; the pen should work the same way, so that people can sketch, mark and highlight in colour straight away.

## What Changes

- **Pen flyout.** While the pen tool is chosen, a flyout next to the toolbar shows the seven ink colours (black, grey, red, orange, green, blue, purple) and the line widths fine, medium and bold, plus a highlighter. The current choice is marked. The flyout follows the toolbar to whichever edge it is on, like the existing flyouts.
- **New strokes use the choice.** A stroke takes the chosen colour and width. Medium keeps today's width, so that nothing changes for people who never open the flyout.
- **Highlighter.** The highlighter draws a wide, see-through stroke in the chosen colour, so that what lies below stays readable. It is a kind of stroke, not a separate tool, and it is selected, moved, recoloured and deleted like any other stroke.
- **Remembered on the device.** The chosen colour and width are kept on the device, as the form of new lines already is, and hold for every board opened there. Before any choice the pen draws black and medium.
- **Stored with the stroke.** A stroke keeps whether it is a highlighter stroke. The server checks this field like the others; strokes stored before this change are drawn as normal strokes.

Not in this change: width that follows the pen's pressure (#39), changing the width of strokes that already exist, and remembering the colour of sticky notes on the device (today it is not remembered, although the issue assumes it is).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: new requirement for choosing the colour, width and highlighter of the pen before drawing, remembered on the device, and the highlighter flag stored and checked with the stroke.

## Impact

- Frontend: `frontend/src/whiteboard/Toolbar.tsx` (pen flyout, `Choice` without dragging), `store.ts` (pen colour and width, kept like `lineRoute`), a small module like `lineRoute.ts` for the stored choice, `Canvas.tsx` (new stroke takes the choice), `model.ts` (`PenData.highlight`, width presets), `ElementView.tsx` (see-through rendering, which the PNG export picks up), tests in `BoardScreen.test.tsx` and next to the new module.
- Backend: `ElementCheck.java` accepts and passes on the optional `highlight` flag of a pen stroke; `ElementCheckTests.java`.
- No change to the API shape beyond the new optional field, no migration of stored boards.
