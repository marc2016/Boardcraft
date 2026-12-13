# Proposal

Issue: #206

## Why

Sticky notes and the note pad (#172) do not fit the restyled cards of the board (parking lot #127, timer #121). Their folded corner (#112, #136) looks odd, above all in Safari, and the pad with its framed sheet edges and dark strip looks busy next to the calm, rounded cards.

## What Changes

- **Sticky notes:** no folded corner any more. A note is paper with all four corners rounded, as the cards of the board are (up to 10 board units, less on small notes), with the same soft shadow. Picked up, a note still tilts and casts a larger, softer shadow; there is no corner left to lift.
- **Note pad:** rounded like a note. The sheets below show as slightly darker edges under the top sheet, without frame lines. The glued strip is a shade darker than the sheet and holds three grip dots; a dotted line marks where a sheet tears off, and a faint plus on the sheet says that a note can be taken from it.
- Pictures and PDFs of a board show the new look. Ink on a note is clipped to the rounded paper.
- No new texts, so no translations.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: notes lose the folded corner (look of a note, lifting, reduced motion, ink clipped to the paper).
- `note-pads`: how a pad looks.

## Impact

Frontend only: `note.ts`, `ElementView.tsx`, `pads.ts`, `model.ts` (the back colours of notes go), `index.css`, and the unit and e2e tests that checked the folded corner. Stored data does not change.
