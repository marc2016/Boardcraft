# Fold the toolbar in two where one row does not fit

Issue: #404

## Why

With the new elements (#386 to #391) the toolbar holds 28 tools. In one row its buttons
cannot shrink below about 860 pixels, so on a window of about 800 to 860 pixels a bar at
the top or bottom runs past the right edge, and at the side of a low window a column runs
past the bottom. Folded in two by hand it fits, but nobody should have to know that, and
at the side of a low window even two columns ran past the edge.

## What Changes

- Where one row (or column) does not fit the window, the toolbar folds in two on its own.
  The switch then shows as pressed but cannot be pressed, and its hint says that one row
  does not fit. With room enough again, the bar goes back to what the person chose.
- Where two rows do not fit either, the buttons that do not fit go into "More tools", as
  on a phone.
- The person's own choice on the device stays as it was; nothing is stored by the fold.

## Capabilities

### Modified Capabilities

- `toolbar-customization`: a new requirement, fitting the toolbar to the window.

## Impact

- Frontend only: `Toolbar.tsx` measures the bar, `toolbarFit.ts` decides how it fits.
- Two new texts (the switch's hint for rows and for columns) in all eight languages.
