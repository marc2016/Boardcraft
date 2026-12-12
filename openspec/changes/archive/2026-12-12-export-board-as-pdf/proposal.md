## Why

Issue: #65

A board can be exported only as a PNG. A PDF is better for printing, handing out and
large boards: it stays sharp at any zoom and its text can be selected and searched.

## What Changes

- "Export as PDF…" in the board menu next to "Export as image", for every member, when
  the board is not empty.
- A dialog chooses the paper: the whole board on one page (default), or A4, A3 or
  Letter in portrait or landscape, where the board is printed at its own size and split
  onto as many pages as needed (at most 64; a larger board is made smaller).
- The board is drawn with the same standalone SVG as the PNG (app typeface and images
  embedded), laid out on pages in a hidden frame and handed to the browser's print
  dialog, where "Save as PDF" makes the file named after the board.
- The choice of paper is remembered on the device.

## Capabilities

### New Capabilities

- `board-pdf-export`: exporting a board as PDF.

### Modified Capabilities

## Impact

- Frontend only: `pdf.ts`, `PdfDialog.tsx`, board menu, `picture.ts` exports two helpers.
- No new dependency.
