# Set pages on a pane

Issue: #59

## Why

The pages beside the board (the board overview, templates, trash, settings, administration) are drawn straight on the drafting-board grid. Their title, buttons and tiles float on the lines, which makes them harder to read and gives the page no clear edge. The sidebar already lies on a surface of its own; the content beside it does not.

## What Changes

- The content area beside the sidebar becomes one pane: the same surface as the sidebar (opaque, or frosted with the glass look), with its border, rounding and shadow. It reaches from the top of the window to the bottom, like the sidebar, and grows with long pages.
- The grid stays visible around the sidebar and the pane, so the drafting-board look remains as a frame.
- Tiles, cards and lists inside a page keep their own surfaces and lie on the pane.
- On narrow screens the pane sits below the navigation bar and fills the width.
- The board screen and the pages before sign-in do not change.
- No new texts: nothing to translate.

Marc chose this variant (A, "one big sheet") out of three mock-ups; the others were tinted section panes like the parking lot and tables (B) and an island bar for the header only (C).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-shell`: the page's content lies on a pane beside the sidebar.

## Impact

- `frontend/src/shell/AppShell.tsx`: the content area gets the surface and its padding.
- Pages that set their own outer padding may lose some, so the content does not sit too far in.
- Screenshots of the README and the product website are retaken (`npm run screenshots`).
