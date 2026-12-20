## Context

The glass look is a set of CSS tokens under `:root[data-glass='on']`
(`--surface`, `--pane`, `--surface-filter`, and darker values in the dark scheme). The
choice lives in `localStorage` (`boardcraft.appearance.glass`) and is applied before the
first render. Safari needs `.glass-tick` (#381) to take a fresh backdrop.

## Decisions

- **One number, 0 to 100 in steps of 10, default 50.** Stored as
  `boardcraft.appearance.glassStrength`. Anything unreadable falls back to 50.
- **Written as a CSS custom property** `--glass-strength` (0 to 1) on the root element;
  the glass tokens compute from it with `calc()`, so no surface needs to know the value
  and switching costs no re-render of the app.
- **Mapping** (s = strength 0 to 1, 0.5 = today):
  - light `--surface` alpha `0.7 - 0.6 s` (0.7 → 0.4 → 0.1),
  - dark `--surface` alpha `0.86 - 0.08 s` (0.86 → 0.82 → 0.78: the light paper of a
    board lies behind it, and below 0.78 secondary text drops under 4.5:1 there),
    dark `--pane` alpha `0.87 - 0.3 s`,
  - blur `2px + 6px s` (2 → 5 → 8 px): more see-through goes with more softening, which
    keeps text readable,
  - `--surface-raised` (dialogs, narrow navigation) stays fixed.
  - Without backdrop blur the existing opaque fallback values win, whatever the strength.
- **The slider sits under the switch**, uses the existing `Slider`, reads out a percentage,
  and is disabled when the glass look is off or overridden by the system.
- **Safari refresh** keeps working: `.glass-tick` uses the same blur variable and only
  changes the saturation.

## Risks

- At 100 % a surface over a busy board is clearly see-through. The contrast test gets a
  case at full strength to keep the 4.5:1 promise.
