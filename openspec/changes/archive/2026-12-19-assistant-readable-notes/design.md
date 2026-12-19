# Design

## Context

`BoardTools.createElements` gives a note the instance's note size unless the model sends
`w` and `h`. Only the browser sizes notes for their text (`grownToFitText` in
`geometry.ts`), and only while a person types. The server cannot measure text as a
browser does; `MindMapLayout.sizeOf` already estimates widths by character classes.

## Decisions

- **Estimate on the server, a little generously.** `TextEstimate.widthOf` (moved out of
  `MindMapLayout`) counts each character by its kind as a share of the font size; it is a
  bit wider than the web app's typeface, so a note sized on the server is never too small
  in a browser. `TextEstimate.lines` breaks text as `wrapText` does: at line breaks,
  between words, and inside a word where a character stops fitting.
- **Same rule as typing.** `NoteFit.height` tries 16 down to 10 px; only when 10 px does
  not fit does the note grow, to the height of its lines at 10 px plus the padding. A
  note never gets lower, and an explicit `h` in `update_elements` wins.
- **Making room in the same call.** After all elements of a `create_elements` call are
  sized, each grown note (top to bottom) pushes the elements of the call that the model
  placed below its old bottom and that overlap it horizontally down by its growth. Elements
  placed in free space by the server already had the grown height; existing elements are
  not moved. Arrows follow because they dock to elements.
- **Tell the model.** The result carries a `note` saying how many notes were made taller,
  so the model plans with the real heights (they are in `created[*].h`).
- **Guidance first.** The instructions ask for one short point per note; growing is the
  safety net, not the plan.

## Shared cases

`layout-cases/note/*.json` hold text, width, height and the height the server gives.
`LayoutCasesTests` checks the server against them; `layoutCases.test.ts` checks that
`grownToFitText` leaves such a note as it is. The frontend's tests measure with a
fallback width, so this checks the rule, not the exact typeface.

## Risks

- A note sized on the server may be a little taller than a browser would make it: it
  only shows more space around the text.
- Moving elements below a grown note can push them onto elements outside the call; the
  model sees the new positions and heights in the result.
