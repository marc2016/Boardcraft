# Design

## Where the choice is kept

On the device (`localStorage`, key `boardcraft.board.toolbar-double`), next to the edge
the toolbar lies at. Whether the bar fits in one row depends on the size of the window,
so a phone and a large screen may well want it differently. The account keeps which
tools there are and their order (`account_toolbars`), which is the same everywhere; mixing
a device-dependent flag into it would also tie it to "Reset to default". Without storage
the choice holds for the visit.

## Layout

The island turns from a flex row into a CSS grid:

- top or bottom edge: `grid-rows-2 grid-flow-col`, so the buttons fill column by column:
  1 above 2, 3 above 4, …
- left or right edge: `grid-cols-2 grid-flow-row`: 1 beside 2, 3 beside 4, …

Both read the person's order in pairs from the start of the bar to its end. The handle,
the dividers and the toggle span both tracks (`row-span-2` / `col-span-2`). The flyouts
are positioned absolutely against the island and are not grid items, so they keep their
place next to the bar. The hidden file input takes no cell.

## The toggle

An `IconButton` with `aria-pressed`, after a divider at the end of the bar, behind
"More tools". Its name follows the edge: "Two rows" or "Two columns". Icon
`mdiViewGridOutline`. Pressed, it takes the quiet accent background rather than the
primary colour of a chosen tool, since it is no tool. Viewers, whose bar holds only
select and hand, get no switch and always see one row.

## Little room

On a cramped window the bar shows at most 8 buttons, "More tools" included, and the
switch after them; nine buttons still fit a 360 px phone, as the buttons may shrink.
In two rows the limit is 16, so that the second row takes what would otherwise go into
the menu.

## Texts

The board screen is not translated yet (last PR of #15). The new texts still come from
`i18n` (`board.toolbar.twoRows`, `board.toolbar.twoColumns`) in all eight languages.
