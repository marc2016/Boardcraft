# Proposal

Issue: #39

## Why

Writing and drawing on an iPad with the Apple Pencil, or with a stylus on Android and Windows, does not feel natural today. The pen tool stores a stroke with one fixed width, a stylus is handled like a mouse, a hand resting on the screen moves the view or ends the stroke, and fast strokes lose points between two frames.

## What Changes

- **Pressure:** a stroke drawn with a stylus stores one pressure per point (`PenData.pressures`, 0 to 1). It is drawn as a filled outline whose width follows the pressure around the chosen width, the same for everybody and in the exported picture. Strokes without pressures, and strokes of a mouse or a finger, look as before. Highlighter strokes keep one width.
- **Pen draws, finger moves:** once a stylus has been used on the device, a finger no longer draws, selects or moves elements; one finger moves the view and two fingers pinch, in every tool. The stylus acts with the chosen tool. A switch in the pen flyout turns this off again; the device remembers it.
- **Palm rejection:** while the stylus touches the board, and shortly after it lifts, new fingers are ignored, and a finger already on the board stops moving the view.
- **More points, smoother strokes:** the stroke takes the coalesced points of each pointer event, and stroke outlines are smoothed.
- **Hover:** a stylus that reports hover (Apple Pencil on recent iPads) shows a dot of the pen's colour and width where it will land.
- **The server** accepts and checks the pressures: numbers from 0 to 1, one per point.
- What the web cannot do is written down in the design (double tap and squeeze of the Pencil, predicted points in Safari, tilt).

Not part of it: the eraser (#87).

## Capabilities

### New Capabilities

- `stylus-input`: pressure, pen-draws-finger-moves, palm rejection and hover of a stylus.

### Modified Capabilities

- `whiteboard-canvas`: a stroke may carry pressures, which the server checks.

## Impact

- Frontend: `Canvas.tsx` (pointer handling), `model.ts` (`PenData.pressures`), `ElementView.tsx` (drawing), `geometry.ts` (bounds and hits), `penStyle.ts` and `Toolbar.tsx` (switch), new dependency `perfect-freehand` (MIT, no dependencies) for the outline.
- Backend: `ElementCheck.pen` checks and keeps `pressures`.
- Real devices: checked by hand on an iPad with Apple Pencil, together with #86.
