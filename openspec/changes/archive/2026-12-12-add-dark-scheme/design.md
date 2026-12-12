## Context

The app uses CSS custom properties for every colour (`--background`, `--foreground`, `--surface`, …) and a `glass` class on `<html>` for the glass look, set from localStorage before the first paint.

## Decisions

- **Default stays light.** Existing users see no change; dark is opt-in. "Match the system" follows `prefers-color-scheme` live.
- **Tokens swapped on `:root[data-scheme='dark']`.** The script that sets the glass class also sets `data-scheme`, so there is no flash. `color-scheme` follows the shown scheme with `only`, which keeps forced darkening (#109) off.
- **The board stays light.** A `.paper` class restores the light tokens on the board canvas, board tiles and template tiles. Element colours are chosen for light paper; darkening them would change what people drew. Floating islands on the board turn dark.
- **New tokens** `--field` (form field background) and `--success` replace hard-coded white and green so that both schemes read well. The destructive button keeps a dark red in the dark scheme so white text stays readable.
- **Contrast** is checked by the existing contrast e2e suite, which now also runs every page in the dark scheme.
