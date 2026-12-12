# Design

## Context

A line is a `LineElement` whose `data` holds its two ends, colour, width, heads, `route` and `dash` (`frontend/src/whiteboard/model.ts`). Its path is computed, not stored: `linePath` in `geometry.ts` returns the points it runs through (two for straight, the corners for elbow, 33 samples for curved). `ElementView` draws the line from that path; `hitsElement` and `boundsOf` use the same path. Text editing goes through `store.startEditing(id)` and `TextEditor`, which has a textarea for text boxes and a one-line input for labelled elements (parking lots, inboxes, `isLabelled`). Double click, double tap and Enter all ask `isEditable(element)`. The server cleans every element's data in `ElementCheck`; `line()` rebuilds the object from known keys only, so an unknown `label` would be dropped today.

## Goals / Non-Goals

**Goals:**
- One optional field on the line, computed placement, reuse of the existing editing path.

**Non-Goals:**
- A position of the label along the line chosen by the user, labels at the ends, label styling.

## Decisions

### Data: `label?: string` in `LineData`
Missing or empty means no label; typing an empty label deletes the key, so lines without a label keep exactly the data they have today. Line breaks are kept (`\n`), at most 200 characters (`LINE_LABEL_MAX`). The server adds `label` to `line()` only when it is a non-empty string, with `string(node, 200)`, which already refuses non-text and too-long values. No migration.

The label is not part of `LineStyle` (`lineStyle.ts`), so it is not remembered for the next line. Duplicating copies `data` whole, so duplicates keep it without extra work.

### Placement: halfway along the path
A new `pathMiddle(points)` walks the segments of `linePath` and returns the point at half the total length (`pathLength` already exists). For elbow lines this is the true middle of the route, not of the bounding box; for curved lines the 32-step sampling is fine enough. `lineLabelBox(line, scene)` lays the text out with the app font at a fixed size of 16 board units (like a text element at medium), centred on that point, with 4 units of padding. Text width comes from the existing text measuring in `text.ts`.

Alternative: store a `t` along the line so the user can drag the label. Left out to keep this change small; `pathMiddle` can later become `pathAt(t)`.

### Drawing
In the `case 'line'` of `ElementView`, after the path and heads, draw a rounded `rect` filled with the board colour (the canvas background, white today; the app is light-only) and a `<text>` with one `tspan` per line, filled with the line's ink colour. Hidden while the line is being edited (`hideText`), as for text boxes. `pathKey` already makes the view redraw when the path changes, so the label follows live, also for moves of others that glide in. `BoardPicture` and the export use `ElementView`, so they get the label too.

### Hit testing and bounds
`hitsElement` for a line also returns true inside the label box; `boundsOf` for a line takes the union with the label box, so selection frames, zoom to fit and the export include it.

### Editing
`isEditable` also accepts a line (`isLineLabelled` is not needed; any line can get a label). `TextEditor` gets a third field, `LineLabelField`: a textarea centred at `pathMiddle`, sized from the label layout plus one line, in the line's colour on the board colour, so nothing jumps. Enter (without Shift) and Escape end editing, Shift+Enter inserts a line break. `typeLineLabel` in `actions.ts` sets or removes `label`, capped at 200. `store.startEditing` already opens one undo step and refuses locked elements and viewers, so undo, locking and viewers need nothing new.

Entry points: `onDoubleClick` and `doubleTapped` in `Canvas.tsx` and the Enter case in `keys.ts` already call `startEditing` for `isEditable`. The bar at a selected line (`SelectionBar`) gets an "Edit label" button next to the line options, for mouse and touch alike, so `TouchActions` stays as it is. The menu of the selection gets "Edit label" when one unlocked line is selected; its closing does not take the focus back to the board while a field is open.

### Reading
`describeLine` in `reading.ts` puts the quoted label after the kind: `Arrow “yes” from “Start” to “Done”`, shortened like other quoted text.

## Risks / Trade-offs

- [A long label on a short line hides the line and its heads] → The background is only as large as the text; heads are drawn first so the label covers them only when the line is shorter than the label. Acceptable; users can shorten the label.
- [Double click on a line that sits under a text box hits the box] → Unchanged order: the topmost element wins, as today.
- [Making lines `isEditable` might pull them into text-only code paths, such as `hasText` uses] → Use a separate check in the places that start editing instead of widening `hasText`; tests cover note, shape and line.

## Migration Plan

None: the field is optional and the server keeps lines without it as they are. Rolling back drops labels on the next store of a line, which is acceptable for an unreleased feature.
