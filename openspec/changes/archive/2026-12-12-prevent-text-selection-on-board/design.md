# Design

## Context

Text on the board is SVG `<text>` inside the canvas surface, which has `select-none` (Tailwind sets `user-select` and `-webkit-user-select`). Pointer capture is taken on `pointerdown`, but the default action of the press is not prevented. Chromium honours the CSS and selects nothing; Safari still begins a text selection on a press and shows it while the pointer moves. The HTML layers above the board sit beside the surface, not in it, so they had no `select-none`.

## Decisions

- **Cancel `selectstart` on the board's root element** instead of calling `preventDefault()` on `pointerdown` or `mousedown`. Preventing the press would also change focus and the compatibility mouse events the board relies on (double click, context menu), while `selectstart` only stops the selection. The listener lets the event through when it comes from an `input`, a `textarea` or an editable element, so the text and to-do editors keep their own selection.
- **Remove an existing selection on a press on the surface.** A selection made before (for example of text outside the board) would otherwise be redrawn while the pointer moves. The board's press already ends editing, so no editor loses a selection it still needs.
- **No `select-none` on the root element itself.** Safari can refuse typing or selecting in a field under `-webkit-user-select: none`; the editors live in the root, so only the overlay layers get the class.

## Risks

- The fix cannot be checked in Safari from CI, which runs Chromium only. The e2e test dispatches `selectstart` the way Safari does and checks that the board cancels it, and that a press removes a selection that already exists. Marc checks it in Safari once.
