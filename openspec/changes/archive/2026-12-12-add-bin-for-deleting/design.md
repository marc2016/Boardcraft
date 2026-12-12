## Context

See proposal.md for why. Today the move gesture in `Canvas.tsx` opens a store step when the drag passes `DRAG_THRESHOLD`, moves the selection inside that step and commits it on pointer up. The surface captures the pointer, so elements on top of it (such as islands) get no pointer events during a drag. `Motion` (from #40) draws deleted sticky notes for a while as "leaving" and offers `exitAs(ids, variant)` to choose how they leave; only notes leave with motion, and only `shrink` exists. Under reduced motion nothing leaves with motion.

## Goals / Non-Goals

**Goals:**
- One undo step for "dragged into the bin", restoring the place before the drag.
- No change to what is stored or sent: the deletion is a normal deletion.
- The bin animation runs only on the screen of the person who dropped.

**Non-Goals:**
- Dropping elements on islands or anywhere other than the bin.
- A keyboard path to the bin.

## Decisions

### Delete inside the open move step

On pointer up over the bin, `Canvas` calls `store.removeWithLines(ids)` while the move step is still open and then `store.commit()`. The step remembers each element as it was before its first change, so the committed entry goes from "before the drag" to "deleted", and undo puts the elements back where they were before the drag. Lines detached by the deletion are part of the same step.

*Alternative:* `store.cancel()` and then `deleteSelection` as a new step. Rejected: others would first see the elements glide back and then shrink, and the sync would send the move twice.

### Hit test of the bin by geometry, not by events

Because the surface captures the pointer, the bin cannot rely on `pointerenter`. `Canvas` keeps a ref to the bin's element and checks in `onPointerMove` whether the pointer's screen point lies inside its rectangle (grown by a few pixels for fingers). The result is kept in state (`overBin`) and passed to the bin, which draws its open lid and highlight from it. `onPointerUp` decides with the point of the up event, so a fast throw counts.

### `Bin.tsx`, shown by the move gesture

A small component rendered by `Canvas` (not by `BoardScreen`), so that the drag state stays local. It is rendered while a move gesture has started (`originals !== null`) and the person can edit. It is a fixed `div` with `aria-hidden`, a lucide trash icon split into can and lid, `right` and `bottom` from the island margin. When the toolbar's rectangle overlaps the corner (toolbar at the bottom on narrow screens, or at the right edge in a short window), the bin's bottom is set above the toolbar's top. It slides in with a short CSS transition; the lid rotates open when `overBin`.

### The bin stays open until the elements have fallen in

After a drop the bin stays shown with its lid open for `BIN_EXIT_MS`, so that the elements visibly fall into it, and then goes away. A new drag in that time takes it over at once.

### Exits towards a point, for every kind of element

`exitAs(ids, variant, toward?)` takes an optional board point. `Leaving` gains `toward`, and a chosen exit applies to every element type, not only notes (the plain `shrink` of a normal delete stays notes-only, as the spec of #40 says). Each variant has its own duration (`EXIT_MS` for `shrink`, `BIN_EXIT_MS` of about 450 ms for the bin variants). `Canvas` draws a leaving element as `ElementView` wrapped in `<g data-motion="exit" data-exit=… style="--exit-dx; --exit-dy">`, with the distance from the element's centre to the bin's centre in board units, so the keyframes can translate there. `ElementView` loses its own leaving branch for that reason and only takes a `leaving` flag that leaves out `data-element`. The helpers that measure the bin live in `binArea.ts`, next to `Bin.tsx` (a different name, as `bin.ts` and `Bin.tsx` would clash on case-insensitive file systems).

Variants: `crumple` for notes (squeezes unevenly, turns, shrinks towards the bin and drops the last bit) and `bin` for everything else (shrinks and moves into the bin). The bin's centre in board coordinates is `store.toBoard` of the bin rectangle's centre at the moment of the drop.

### Reduced motion: a fade

Under reduced motion `Motion.handle` today skips leaving altogether. A chosen bin exit becomes `fade` instead (opacity to 0 in about 150 ms, no transform), and `index.css` exempts `[data-exit='fade']` from the reduced-motion rule that switches animations off. The bin appears and disappears without sliding and shows its open state only by colour.

## Risks / Trade-offs

- [The bin lies over elements in the corner, and a person may want to drop a note there] → The bin is only 64 px large and is shown only during the drag; letting go beside it moves as usual. The e2e test covers letting go close to it.
- [A finger hides the bin] → The hit area is a little larger than the drawn bin for touch pointers, and the bin is highlighted, so the person sees it before lifting.
- [Someone else deletes a dragged element during the drag] → `removeWithLines` skips elements that are gone; the rest are deleted.
- [Crumple keyframes look different across browsers for SVG groups] → Transforms only use `transform-box: fill-box` as the existing note keyframes do; checked in Chromium and in the touch projects of Playwright.

## Migration Plan

Frontend only; ships with the next release. Nothing to migrate or roll back beyond reverting the change.
