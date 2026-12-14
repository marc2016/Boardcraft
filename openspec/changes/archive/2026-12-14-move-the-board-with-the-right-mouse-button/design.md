## Context

`Canvas.tsx` starts a `pan` gesture for the middle button, the space bar and the hand
tool. A right press does nothing on `pointerdown`, and `onContextMenu` opens the menu of
the selection. Browsers fire `contextmenu` at different times: on macOS and Linux when
the right button goes down, on Windows when it comes up.

## Decisions

- **A right press with a mouse starts a pan** that only moves the view once the pointer
  has travelled `DRAG_THRESHOLD` (4 px), so a click with a shaky hand does not nudge the
  view.
- **The menu waits for the release.** When `contextmenu` arrives while the right pan is
  pressed (macOS, Linux), it is swallowed and remembered; on release without a drag the
  menu opens at the release point. When `contextmenu` arrives after the release
  (Windows), it opens the menu as before, unless that press was a drag.
- Ctrl-click on a Mac comes as a left press with Ctrl and is not touched; neither are the
  keys that open the menu.
- The cursor shows `grabbing` while a right drag moves the view.

## Risks

- A browser that sends `contextmenu` neither at press nor at release would open no menu.
  All current engines send it at one of the two.
