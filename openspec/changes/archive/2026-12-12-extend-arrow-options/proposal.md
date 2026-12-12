# Proposal

Issue: #54

## Why

Arrows are the main way to connect ideas on a board, but today they can say little: the selection bar only toggles the head at the end, every line is solid and of one width, there is a single kind of head, and a line is either straight or elbow. The data already knows a head at each end (`startHead`, `endHead`) and a `width`, so most of what people ask for only has to be offered and stored.

## What Changes

- **Heads at both ends.** The head of the start and the head of the end are chosen separately, so a line can have no head, a head at the end, at the start, or at both. This replaces the single "Arrowhead" toggle in the bar at the selection.
- **Kinds of heads.** Each end can take one of: arrow (the filled triangle of today), open arrow, circle, diamond, bar and crow's foot.
- **Line style.** Solid, dashed or dotted.
- **Line width.** Thin, medium and thick. Medium is today's width.
- **Curved lines.** A third form next to straight and elbow: a smooth curve that leaves and enters docked ends at a right angle to their side, like an elbow line does.
- **Applies to the selection, remembered for the next line.** Every choice applies to all selected lines as one step and is kept on the device for the next line, as the form of a line already is. Before any choice a new line looks as it does today: no head at the start, an arrow at the end, solid, medium, straight.
- **Everywhere a line is drawn.** The board, the board picture in the overview and the exported image show the new looks.
- **Stored and checked.** The server stores the kind of each head and the line style, accepts the curved form, and refuses unknown values. Lines stored before keep their look.

Not in this change: drawing arrows with the keyboard (#12), hollow variants of circle and diamond, labels on lines, and curves whose bend can be dragged by hand.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: new requirements for heads at both ends, kinds of heads, line style and width, curved lines, remembering these choices for the next line and checking them on the server; the requirement on straight and elbow lines gains the curved form.

## Impact

- Frontend: `model.ts` (`LineData`, `LineRoute`, new head kinds and line styles), `geometry.ts` (curved route, head outlines), `ElementView.tsx` (dashes, head kinds), `SelectionBar.tsx` and `actions.ts` (new controls instead of "Arrowhead"), `lineRoute.ts` becomes the remembered line style, `store.ts`, `Canvas.tsx` and connected copies take it for new lines.
- Backend: `ElementCheck.line` keeps and checks the new fields and the form `curved`; tests in `ElementCheckTests` and `WhiteboardTests`.
- Data: two new optional fields per line end kind and one for the style; no migration, missing fields mean today's look.
- Runs alongside the icon (#66) and timer (#70) changes; this change touches neither the requirements they modify nor their files beyond the selection bar, where it only changes the line controls.
