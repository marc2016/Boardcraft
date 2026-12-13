# Design

## Context

`AppShell` lays out the sidebar (`aside.surface`, sticky, full height) and `main`, which holds the route. The body draws the grid. Every page fills `main` with its own padding (`px-1 py-4 md:px-4 md:py-6` on the overview). Inner elements use the `surface` utility: tiles, cards, lists, empty states.

## Decisions

- **The pane is `main` itself.** `main` gets the `surface` utility, so the glass look, the opaque look and the dark scheme follow from the tokens without new values. The alternative, a wrapper in every page, would repeat itself and miss pages added later.
- **Full height.** `main` takes at least the height of the window minus the shell's padding and the update notice, so its bottom edge lines up with the sidebar's. Longer pages make it grow; the page scrolls as today.
- **Padding.** The pane gets `p-2 md:p-4`; the pages keep their own padding, so the content sits about as far from the pane's edge as the sidebar's entries sit from theirs.
- **Surfaces on the pane stay as they are.** With the glass look, a tile on the pane is a frosted surface on a frosted surface; the mock-up showed that it reads well, and tiles keep their shadow so they still look like things one can pick.
- **Narrow screens.** The pane fills the width below the navigation bar, with the same rounding.
- **Not touched:** the board screen, the sign-in and registration pages, the join page for guests, dialogs.

## Risks

- Sticky or full-height things inside a page (none today) would measure against the pane instead of the window.
- The pane's `backdrop-filter` makes it a containing block for fixed elements inside it. Dialogs and menus render in portals, so they are not affected; the update notice lives outside `main`.
