## Context

A line is a `LineElement` with `LineData { from, to, color, width, startHead, endHead, route? }` (`frontend/src/whiteboard/model.ts`). `ElementView` draws it as one SVG `<path>` through the points of `linePath` (`geometry.ts`), and a filled triangle from `arrowHead()` at each end whose flag is set; the stroke is shortened so that it ends inside the head. `BoardPicture` reuses `ElementView` for the overview picture and the PNG export, so whatever `ElementView` draws reaches both.

New lines come from `newLine()` in `actions.ts` (arrow tool in `Canvas.tsx`, arrows from a docking point, connected copies): ink, `STROKE_WIDTH` (3), no start head, end head, and `store.lineRoute`, which `lineRoute.ts` keeps in `localStorage` under `boardcraft.board.line-route`. The bar at the selection (`SelectionBar.tsx`) offers "Arrowhead" (`toggleArrowhead`, end only) and the two form buttons "Straight" and "Elbow" (`setRoute`, which also sets the remembered form).

The server's `ElementCheck.line` keeps `from`, `to`, `color`, `width` (1 to 32), `startHead`, `endHead` and `route` (`straight` or `elbow`, missing means straight) and refuses unknown values.

The icon change (#66, `add-board-icons`) and the timer change (#70, `add-board-timer`) are planned in parallel. Icons modify the requirements "Elements", "Docking points", "Connected copy" and "Export as image" and add a dockable element type; this change leaves those requirements alone and only adds its own.

## Goals / Non-Goals

**Goals:**

- Choose the head of each end separately, among six kinds.
- Choose solid, dashed or dotted, and thin, medium or thick.
- A curved form next to straight and elbow.
- All choices on the selection in one step, remembered on the device for the next line.
- Old lines and old data look as before; no migration.

**Non-Goals:**

- Keyboard drawing of arrows (#12).
- Hollow circle and diamond (UML aggregation), labels on lines, a draggable bend of a curve. These can become their own issues.
- Changing the colour handling of lines.

## Decisions

### Data: keep the flags, add the kinds

```ts
export type HeadKind = 'arrow' | 'open' | 'circle' | 'diamond' | 'bar' | 'crowfoot'
export type LineDash = 'solid' | 'dashed' | 'dotted'
export type LineRoute = 'straight' | 'elbow' | 'curved'

interface LineData {
  // as today: from, to, color, width, startHead, endHead, route?
  startKind?: HeadKind // missing: 'arrow'
  endKind?: HeadKind   // missing: 'arrow'
  dash?: LineDash      // missing: 'solid'
}
```

`startHead`/`endHead` keep saying whether an end has a head; the kind says which. "None" in the bar sets the flag to false and keeps the kind, so switching the head back on restores it. Helpers `headOf(line, end)` (a kind or `none`) and `dashOf` give the defaults, like `routeOf`.

Alternative considered: turn `startHead`/`endHead` into `HeadKind | 'none'`. Cleaner, but every stored line and every client in the field would read a changed type at once; the additive fields need no migration, and a tab still open on the old version keeps drawing heads (as arrows).

### Widths

Three named widths, using the same numbers as the pen: thin 2, medium 3 (`STROKE_WIDTH`, every line today), thick 6. `width` stays a number in the data and on the server (still 1 to 32), so nothing is migrated; the bar marks a width only when all selected lines have exactly that number. Head sizes already scale with `width` in `arrowHead()`; the new kinds do the same.

### Drawing heads

`geometry.ts` gets `headShape(kind, from, tip, width)`, returning what to draw (a polygon, a polyline or a circle) and how far the stroke must stop short of the tip:

| Kind      | Drawn as                                          | Stroke ends            |
| --------- | ------------------------------------------------- | ---------------------- |
| arrow     | filled triangle, as today (still a `<polygon>`)    | inside the head        |
| open      | two strokes from the tip, same angle as arrow     | at the tip             |
| circle    | filled circle touching the tip                    | at the circle          |
| diamond   | filled diamond with one corner at the tip         | at the far corner      |
| bar       | short stroke across the line at the tip           | at the tip             |
| crowfoot  | three strokes fanning from a point to the tip end | at the tip             |

The stroke is cut back along the path (`trimmedPath`), so that it also ends inside a head on a curve. Heads are always drawn solid, also on a dashed or dotted line, and in the line's colour. The orientation comes from the last segment of the drawn path, which for a curve is the tangent (see below).

### Dashes

`stroke-dasharray` scaled by the width: dashed `4w 3w`, dotted `0 2w` with the round caps the path already has, so dotted lines show round dots. On elbow lines the pattern runs around the corners; that is acceptable.

### Curved lines

`linePath` returns, for `curved`, a cubic Bézier sampled into 32 points. The ends are the same `RouteEnd`s the elbow route uses. A docked end leaves along its side's normal; a free or loosely attached end leaves horizontally or vertically, whichever is the larger distance towards the other end, so that a free curve is a gentle S, not a straight line. The control points lie at 40 % of the distance between the ends along those directions, at least `ELBOW_STUB`.

Because the result is a polyline like the elbow route, hit testing, the selection outline, the end handles, `pathKey`/`fromPathKey` and the heads work unchanged. Thirty-two points are smooth at any useful zoom; `ElementView` may draw the points with a `C` path later if needed, without changing the data.

### Bar at the selection

The single "Arrowhead" button and the two form buttons give way to three controls shown when lines are selected:

- **"Head at the start"** and **"Head at the end"**: popovers with None and the six kinds, each a button with a small drawing of the head; the button in the bar shows the current choice (a plain line when the selection is mixed). The names are spelled out because "End" would also match "Send to back".
- **"Line"**: a popover with three rows: style (Solid, Dashed, Dotted), width (Thin, Medium, Thick) and form (Straight, Elbow, Curved). Buttons keep their accessible names ("Straight", "Elbow"), so existing tests find them inside the popover.

The popovers follow the pattern of the shape palette and stay open after a choice, so several can be made in one go. Each choice calls one action in `actions.ts` (`setHead(store, end, kind | 'none')`, `setDash`, `setLineWidth`, `setRoute`) built on `changeSelection`, so the change on all selected lines is one undo step and is sent like any other edit.

### Remembered on the device

`lineRoute.ts` becomes `lineStyle.ts`, after the model of `penStyle.ts`: one record `{ start, end, dash, width, route }`, where `start` and `end` are a kind or `none` and `width` is thin, medium or thick, under `boardcraft.board.line`, each field checked on reading and replaced by its default when unknown. If there is no record yet, the form is read from the old key `boardcraft.board.line-route`, so nobody loses the form they chose. `store.lineStyle` replaces `store.lineRoute`; `newLine()` takes the style. Each action of the bar also stores its field, as `setRoute` already does.

### Server

`ElementCheck.line` keeps `startKind`, `endKind` and `dash` and writes their defaults when missing (`arrow`, `arrow`, `solid`), as it does for `route`. Unknown values are refused. `ROUTES` gains `curved`. `width` keeps its rule.

### Screen readers

`reading.ts` keeps calling a line with a head "Arrow" and one without "Line"; style and kinds are not read out. Nothing changes there.

## Risks / Trade-offs

- [A tab still open on the old version receives a curved line] → It does not know the form and draws it straight until reloaded. Acceptable; the server is the same for both.
- [Crow's foot and bar sit at the very end and may be hidden under a docked element's outline] → They are drawn at the tip, which lies on the outline, so they sit across it, as in diagram tools. Checked in a test picture.
- [The bar grows] → Three line controls replace three today, so its width stays about the same.
- [Selection bar is also touched by #66] → Icons only change the colour branch of the bar; the line controls are a separate block. A merge conflict there would be small.
