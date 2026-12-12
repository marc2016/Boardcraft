# Design

## Decisions

- **Cancel the stylus's touches, not the fingers'.** A non-passive `touchstart`/`touchmove` listener on the board calls `preventDefault()` when a changed touch has `touchType === 'stylus'`, as described for Scribble in the Apple developer forums ("Safari IpadOS14 missing PointerEvents with Scribble"). Pointer events still come, since they are not touch events. Fingers keep their behaviour (`touch-action: none` already covers them), and a stylus on a button, link, field, iframe or video on the board still presses it, because cancelling `touchstart` would suppress the click there.
- **A cancelled stylus stroke is finished, not dropped.** On `pointercancel` of a stylus during a stroke, the board does what it does on `pointerup`: the stroke is settled on its note and committed. Other cancelled gestures (moving, a finger's stroke) are still undone, as before.

## Not done

- Telling users to turn Scribble off. That stays the fallback if strokes are still lost on the device.
