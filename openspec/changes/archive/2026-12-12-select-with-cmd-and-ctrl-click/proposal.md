# Proposal: Select several elements with Cmd-click and Ctrl-click

Issue: #74

## Why

Several elements can be selected with Shift-click, with a frame over the empty board and with Ctrl/⌘+A. People who come from other tools also reach for ⌘-click on a Mac and Ctrl-click on Windows and Linux, which today does nothing more than a plain click: it selects only the clicked element and throws the rest of the selection away.

## What Changes

- **⌘-click on a Mac, Ctrl-click on Windows and Linux** adds an element to the selection or takes it out, exactly as Shift-click does, and does not start moving it.
- **The same key while dragging a frame** over the empty board adds what the frame touches to the selection, exactly as Shift does.
- **Ctrl-click on a Mac stays the right click.** It opens the menu of the selection as before and does not toggle. The ⌘ key on Windows and Linux (the Windows or Super key) changes nothing.
- **The README** names the new keys next to Shift where it describes working on a board.

Out of scope, and left for a follow-up issue if wanted: starting a frame on top of an element with a key held (today a press on an element moves it), and selecting only the elements that lie fully inside the frame with Alt (today every element the frame touches is selected).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: the scenario "Selecting" of "Editing elements" names ⌘-click and Ctrl-click next to Shift-click, and new scenarios say that the key also adds with a frame and that Ctrl-click on a Mac stays the right click.

## Impact

- `frontend/src/whiteboard/Canvas.tsx`: `startSelecting` and the end of a frame treat the platform's toggle key like Shift.
- A small shared helper for "is this an Apple device" and "is the toggle key held", taken out of `SelectionMenu.tsx`, which already decides between ⌘ and Ctrl for its key labels.
- Unit tests in `BoardScreen.test.tsx`, README. No server, API or data change.
