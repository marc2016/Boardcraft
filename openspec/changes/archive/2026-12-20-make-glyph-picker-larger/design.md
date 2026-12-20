## Context

`PickerFrame` in `GlyphPicker.tsx` draws the tabs, the search, the categories and a
virtual list of rows with a fixed `COLUMNS = 6`. It is used by three pickers: the tool
"Emoji and icons" (`GlyphPicker`, in a `Flyout` 17.5 rem wide), the reaction picker
and the mind map mark picker.

## Decisions

- **Columns from the measured width, only where asked.** `PickerFrame` gets an option
  `fit`: then a `ResizeObserver` on the list reads its `clientWidth` (without the
  scrollbar) and uses `floor(width / 44)` columns, at least 4. Without `fit` it keeps
  six, so the two small pickers look as before. The same observer keeps the measured
  list height up to date, which the virtual list uses to know which rows are in view.
- **Sizes.** The flyout of the tool is `w-[28rem]`: 448 px minus 16 px padding leaves
  432 px, nine cells of 44 px also with a classic 15 px scrollbar. The list is
  `clamp(8rem, 100dvh - 34rem, 26rem)` on a narrow screen and `clamp(8rem, 100dvh - 24rem, 26rem)` from the `sm` width on: 26 rem on a desktop, and on a phone
  the height that leaves the islands above and below the picker uncovered. `max-w-[calc(100vw-1.5rem)]` stays, so a 390 px phone gets
  350 px of list and seven cells.
- Cells keep at least their 44 px, the touch target size. A row is a grid of equal
  columns over the whole width, so that no empty strip is left at its end.

## Risks

- A phone in landscape has little height; the list keeps at least 8 rem there, about
  what `30vh` gave before.
