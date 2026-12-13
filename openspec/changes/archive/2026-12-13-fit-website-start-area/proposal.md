# Fit the start area of the product website on the screen

Issue: #285

## Why

The first screen of the product website is taller than a laptop window. On a window of
about 1440 × 820 the start area is about 1,350 px tall: the status line, the heading, a
long lead text and the buttons fill the screen, and the large app screenshot starts near
its bottom edge and is cut off. On a phone the screenshot is not on the first screen at all.

## What Changes

- On screens at least 1024 px wide and 560 px tall the start area becomes two columns:
  the text on the left, the app screenshot on the right. Its height follows the window
  (at most 720 px), and the screenshot shrinks to the height that is left.
- The lead text is shortened to two sentences; the features below still list everything.
- Less space above the heading and between its parts; a slightly smaller heading.
- Narrow screens keep the stacked layout, which is now shorter.

## Impact

- `website/index.html`, `website/styles.css`
- Spec `product-presentation`: the first screen shows the heading, the buttons and the
  whole app screenshot on a laptop.
