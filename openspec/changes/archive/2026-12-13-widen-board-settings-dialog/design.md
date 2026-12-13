## Context

`BoardSettingsDialog` passes `max-w-xl` (36rem) to the shared `DialogContent`, which
is `w-[calc(100vw-2rem)]` wide. Another change (several board owners) is reworking the
content of the same dialog, so this change touches only the width.

## Decisions

- **48rem (`max-w-3xl`).** Marc chose it over 42rem. It gives the member rows and the
  link fields room, and still leaves the overview visible around the dialog on a
  laptop screen.
- **Only the maximum changes.** The width below it still comes from `DialogContent`,
  so phones keep their margin of 1rem on each side.
