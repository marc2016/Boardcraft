# Design

## Context

`AppShell` lays out the sidebar (`aside.surface`, sticky, full height) and `main`, which holds the route. The body draws the grid. Every page fills `main` with its own padding (`px-1 py-4 md:px-4 md:py-6` on the overview). Inner elements use the `surface` utility: tiles, cards, lists, empty states.

## Decisions

- **The pane is `main` itself.** `main` gets a `pane` utility: the `surface` look with its own background token `--pane`. The alternative, a wrapper in every page, would repeat itself and miss pages added later.
- **`--pane` is a shade below the surfaces.** Without the glass look a surface is opaque white (dark: `#171d27`), so white cards on a white pane would only be told apart by their shadow. The pane is `#f7f9fc` in the light scheme and `#131922` in the dark one; with the glass look it is the frosted surface itself (dark: a little thinner than the cards).
- **Full height.** `main` is a flex item of the shell's row, which is at least as tall as the window, so it stretches down to the sidebar's bottom edge without a height of its own. Longer pages make it grow; the page scrolls as today.
- **Padding.** The pane gets `p-2 md:p-3`; the pages keep their own padding, so the content sits about as far from the pane's edge as the sidebar's entries sit from theirs.
- **Surfaces on the pane stay as they are.** With the glass look, a tile on the pane is a frosted surface on a frosted surface; the mock-up showed that it reads well, and tiles keep their shadow so they still look like things one can pick.
- **Narrow screens.** The pane fills the width below the navigation bar, with the same rounding.
- **Not touched:** the board screen, the sign-in and registration pages, the join page for guests, dialogs.

## Risks

- Sticky or full-height things inside a page (none today) would measure against the pane instead of the window.
- The pane's `backdrop-filter` makes it a containing block for fixed elements inside it. Dialogs and menus render in portals, so they are not affected; the update notice lives outside `main`.
