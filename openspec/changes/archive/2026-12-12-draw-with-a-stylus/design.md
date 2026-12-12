# Design

## Context

Pointer events tell a stylus apart (`pointerType === 'pen'`) and give `pressure` (0 to 1), `tiltX`/`tiltY`, coalesced events and, in Chromium, predicted events. The canvas already treats `touch` separately (pinch, long press, larger reach) and a pen like a mouse.

## Decisions

### Pressures stored per point, beside the points

`PenData.pressures?: number[]`, one value per point, rounded to two decimals. Old strokes and strokes of a mouse or finger have none and are drawn as today, as a stroked path. Keeping pressures in their own array leaves every function that moves, scales or animates `points` untouched; they keep the array as it is. Only a stylus stroke gets pressures; the highlighter ignores them, as a marker has one width.

### Drawing: a filled outline from `perfect-freehand`

A stroke with pressures is drawn as a filled path, the outline that `perfect-freehand` computes from the points and pressures, with `size` = the chosen width and `thinning` 0.6: full pressure draws 1.6 times, a light touch 0.4 times, a middle pressure exactly the chosen width. Smoothing and streamline are set lightly so that the stroke stays where it was drawn. The outline is computed from the stored data alone, so it is the same for everybody, in the replay and in the exported picture. Bounds and hits take 1.6 times the width as the stroke's width.

Alternative: one `<path>` per segment with its own `stroke-width` was simpler but shows joints and makes thousands of nodes.

### Pen draws, finger moves

A device remembers (`localStorage`, next to the pen style) whether a stylus was seen. Until then nothing changes. Once one is seen, and while the switch "Only the stylus draws" in the pen flyout is on (default), a finger:

- with one finger moves the view, in every tool, never starts a stroke, a selection, a move or a long press;
- with two fingers pinches, as today.

The stylus acts with the chosen tool as a mouse would. Turning the switch off brings back the touch behaviour of #38.

### Palm rejection

- While a stylus is down, a new finger is ignored for as long as it stays down.
- When the stylus goes down while one finger moves the view, that move stops; the finger is ignored until it lifts.
- For 600 ms after the stylus lifts, a new finger is ignored too, since the hand often lands or lifts between two strokes.

iPadOS already rejects most of the palm itself (the browser gets `pointercancel` for it); these rules cover the rest. Rejection by the size of the contact (`width`/`height`) is not used: Safari reports it unreliably.

### Coalesced points

During a stroke, each `pointermove` takes `getCoalescedEvents()` where the browser has it, so that a fast stroke keeps its shape. Points closer than 1.5 screen pixels are still dropped, as today.

### Hover

When the pen tool is chosen and a stylus moves over the board without touching it (`pointermove` with `pointerType === 'pen'` and no buttons), a dot of the pen's colour and width shows where it will land. It goes when the stylus leaves or touches.

## What the web cannot do

- **Double tap and squeeze** of the Apple Pencil are not passed to web pages in Safari; tool switching by the Pencil is not possible. (#87 may use the eraser button of Windows pens, `button === 5`.)
- **Predicted points** (`getPredictedEvents`) exist in Chromium but not in Safari; they are not used, since the iPad is the target and coalesced points already help.
- **Tilt** (`tiltX`/`tiltY`, `altitudeAngle`) is reported, but a shading effect like a pencil lead is not part of this change.
- **Latency** of Safari's rendering cannot be lowered from the page (no low-latency canvas in Safari); the stroke is drawn as SVG as before.

## Risks

- Strokes with pressures are larger to send (one more number per point, at most 5,000). Acceptable.
- Older clients ignore `pressures` and draw a stylus stroke with one width; nothing breaks.
- The real feel can only be checked on a device; emulated tests send pen pointer events with pressure via CDP.
