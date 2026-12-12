# Design

## Context

A new stroke is made in `Canvas.tsx` on pointer down with `color: 'ink'` and `width: STROKE_WIDTH` (3). `PenData` holds `points`, `color` and `width`; the server (`ElementCheck.pen`) checks the colour against the ink colours and the width between 1 and 32, and drops every other field. `ElementView` draws a stroke as one SVG path, and the PNG export serialises that SVG, so anything drawn there is exported too.

The toolbar already has two flyouts (sticky-note colour, shape kind) built from `Flyout` and `Choice`; a `Choice` can also be dragged onto the board to place an element. The note colour lives only in the store and is not stored on the device. The form of new lines is: `lineRoute.ts` reads and writes it in `localStorage`, and the store loads it at start.

## Goals / Non-Goals

**Goals:**
- The pen flyout with colour, width and highlighter, in the same look and behaviour as the existing flyouts on all four toolbar edges.
- The choice remembered per device, following the pattern of `lineRoute.ts`.
- Highlighter strokes that every client and the PNG export draw the same way.

**Non-Goals:**
- Pressure-dependent width (#39).
- A width control in the bar at the selection; existing strokes keep their width.
- A keyboard shortcut for colours or widths.
- Remembering the sticky-note colour on the device.

## Decisions

**Width presets instead of a slider.** Fine 2, medium 3, bold 6, highlighter 16. Medium equals today's `STROKE_WIDTH`, so the default look does not change. Presets fit the flyout of square choices, are easy to hit on touch, and keep a board consistent. A slider was considered and left out: it needs a different control in the flyout and gives little in a whiteboard.

**Highlighter as a flag on the stroke, not as a width or a new element type.** `PenData` gets an optional `highlight: boolean`. Its width is stored as 16 like any width, so the existing width check holds. A flag makes the see-through look explicit for every client instead of guessing it from the width; a new element type would duplicate selection, hit testing and export for no gain. The server treats a missing flag as `false`, refuses anything other than a boolean, and stores the flag on every stroke it checks. Strokes without the flag are therefore unchanged.

**See-through by stroke opacity.** A highlighter path is drawn with `strokeOpacity` about 0.35 and keeps round caps and joins, so that the stroke reads as one band. Overlap within one path does not darken, because opacity applies to the whole path. A blend mode (`multiply`) was considered and rejected: it is not reliably kept by the SVG-to-PNG export. Highlighter strokes are drawn at their order like any element; they are not pushed below other elements, so they cover what was there with a tint, which is what a marker on paper does.

**What the flyout holds.** One `Flyout` with two groups: the seven colour swatches, a divider, then fine, medium, bold and highlighter, each drawn as a line of that width in the chosen colour. On a horizontal toolbar the colours form one row and the widths a second row below; beside a vertical toolbar they form two columns. A single row of eleven was too wide for a phone. The highlighter is mutually exclusive with the three widths and keeps the chosen colour.

**Choice without dragging.** `Choice` currently requires `onDrop`. It becomes optional; without it the button only chooses and does not start a drag ghost, since dropping a pen colour onto the board places nothing.

**Stored choice.** A module `penStyle.ts` beside `lineRoute.ts` with key `boardcraft.board.pen`, holding `{ color, width }` where width is `'fine' | 'medium' | 'bold' | 'highlighter'`. Unknown or broken values fall back to black and medium; without storage the choice holds until the page closes. The store gets `penStyle` and one setter `setPenStyle` that takes either part and writes through, like `setLineRoute`.

## Risks / Trade-offs

- [An older client that is still open drops the `highlight` flag when it changes such a stroke (for example moves it), turning it into a solid wide stroke.] → Clients reload after a deploy; the window is short and the stroke stays in place, only less see-through.
- [A black highlighter at 0.35 opacity reads as grey.] → Acceptable; the colour list stays the same for pen and highlighter to keep the flyout simple.
- [The flyout gets long with eleven choices.] → Two rows, or two columns beside an upright toolbar, keep it at seven choices in either direction; end-to-end tests check it fits at every edge and on a phone.

## Migration Plan

No data migration. Deploy backend and frontend together as usual. Rollback: an older server drops the `highlight` flag on the next save of a stroke; strokes stay, drawn solid.
