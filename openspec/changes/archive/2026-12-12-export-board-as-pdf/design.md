## Context

`picture.ts` already draws the board as a standalone SVG with the Inter typeface and
images embedded, and turns it into a PNG.

## Decisions

- **Print dialog instead of a PDF library.** The SVG uses real `<text>` and the variable
  Inter font as WOFF2. PDF libraries in the browser (jsPDF with svg2pdf) need TTF fonts
  and redraw SVG themselves, which would change the look and add some hundred kB. The
  browser's own print engine renders the exact SVG as vector PDF with the embedded font,
  and text stays selectable. The cost: the person confirms "Save as PDF" in the print
  dialog instead of getting a download at once. The dialog says so.
- **Pages**: one page sized to the board (scaled down to A0 at most), or tiles of the
  chosen paper with 10 mm margins at the board's own size (96 px per inch); more than 64
  tiles shrink the board in 10 % steps until it fits.
- **File name**: browsers suggest the title of the printed document; it is the board's
  name, as for the PNG.
- **Not in this change**: only the selection, and one page per frame or group. The
  picture draws whatever lies in its box, so a selection-only export needs a filtered
  scene first; left for later.
