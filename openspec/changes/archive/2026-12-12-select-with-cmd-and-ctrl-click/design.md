# Design: Select several elements with Cmd-click and Ctrl-click

## Context

`startSelecting` in `Canvas.tsx` decides what a left press with the select tool does. `adding = event.shiftKey || store.multiSelect` turns a press on an element into a toggle (no move) and a press on the empty board into a frame that starts from the current selection. On a Mac, Ctrl and a left click send a left `pointerdown` with `ctrlKey` and then a `contextmenu`; `onContextMenu` already lets that press give way to the menu as long as it has not begun moving anything. `SelectionMenu.tsx` has `onApple()`, which tests `navigator.userAgent` for Mac, iPhone and iPad to label keys as ⌘ or Ctrl.

## Goals / Non-Goals

**Goals:** ⌘-click (Apple) and Ctrl-click (others) toggle like Shift-click, the same key adds with a frame, Ctrl-click on a Mac keeps opening the menu.

**Non-Goals:** a frame started on an element, Alt for "fully inside", any change on touch (#38 covers it with "Select several").

## Decisions

1. **One toggle key per platform.** `togglesSelection(event)` returns `event.metaKey` on Apple devices and `event.ctrlKey` elsewhere. Accepting both everywhere would make a Ctrl-click on a Mac toggle the element before the context menu opens, and the menu would then act on a changed selection. Meta on Windows and Linux belongs to the system, so it is not used.
2. **Same path as Shift.** `adding` becomes `event.shiftKey || togglesSelection(event) || store.multiSelect`, so toggling and adding frames reuse the existing code, undo and announcements without a second branch. The check at the end of a frame that clears the selection on a tap while "Select several" is on also treats the key like Shift.
3. **Platform detection moves to a shared module** `whiteboard/platform.ts` with `onApple()` and `togglesSelection()`; `SelectionMenu.tsx` imports it. It stays a user agent test, as today, so tests can switch it by stubbing `navigator.userAgent`.

## Risks / Trade-offs

- **Ctrl-click on Windows used to select only the clicked element.** Nobody relies on a key that did nothing special; the new behaviour is what such users expect.
- **A Mac with an external Windows keyboard** sends the Windows key as Meta, so that key toggles there, which matches the labels the menu already shows.
- **iPad with a keyboard** counts as Apple, so ⌘-click toggles, consistent with ⌘A in the menu.
