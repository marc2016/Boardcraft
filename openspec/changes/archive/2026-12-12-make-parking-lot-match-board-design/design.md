## Context

A lot is drawn in two layers: the box and the label in the board's SVG (so they appear in
pictures), and the count, the parked cursors and the button in an HTML overlay that moves
and zooms with the lot. The overlay list has `overflow: hidden` so that cursors that do not
fit are cut, which also cut the outer `ring-2` of one's own cursor.

## Decisions

- **Card like a timer (#121).** Tint `shapeBackground(color, 20)`, `rx` 12, the offset
  `note-shadow` rect of notes and to-do lists. No stroke.
- **Accent.** The sign and the bay's dashes use the lot's icon colour (`ICON_COLORS`, 3:1
  on white), and the app's blue for a white lot, as the timer does.
- **Bay.** A dashed rect between the header and the button, drawn in SVG with
  `bayBox(lot)`; the overlay list lies on the same box with `BAY_PADDING` inside, and
  `parkedCapacity` counts within it. The dashes keep the "zone" reading of the old frame
  without looking like a selection.
- **Own cursor.** `ring-inset` instead of an outer ring: it can never be clipped, and the
  padding of the bay keeps the shadows of the pills inside too.
- **Button.** The shared `Button` (`default` / `outline`), rounded-full, with car icons;
  its height stays `PARKING_BUTTON`, so the layout and the minimum size are unchanged.

## Risks

- The label is 28 units narrower, for the sign. Long labels were already cut with a clip.
