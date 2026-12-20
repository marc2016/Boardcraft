# Make the emoji and icon picker larger

Issue: #385

## Why

The picker of the tool "Emoji and icons" is small: 17.5 rem wide, six cells per row and
a list of at most 16.5 rem or 30 % of the screen in height. Finding an emoji or an icon
takes a lot of scrolling. Marc asked for a larger window.

## What Changes

- The picker next to the toolbar becomes wider (28 rem, nine cells per row on a
  desktop) and its list taller (up to 26 rem; on a phone as tall as fits between the islands).
- The number of cells per row follows the width the list really has, so that a phone,
  where the picker is as wide as the screen allows, gets as many cells as fit (seven
  on a common phone instead of six) and the grid never runs out of the window.
- The arrow keys move by the row length shown.
- The smaller pickers for reactions and mind map marks keep six cells per row.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: a requirement on the size of the emoji and icon picker.

## Impact

Frontend only: `frontend/src/whiteboard/GlyphPicker.tsx` and an e2e test. No new texts.
