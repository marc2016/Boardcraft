# Design: Sticky notes with a folded corner

## Context

See proposal.md for the why. Today:

- `Box` in `ElementView.tsx` draws a note as two `<rect>`s: `.note-shadow` (offset 1, 3, `rgb(17 24 39 / 0.14)`) and `.note-paper` (`rx=5`, fill from `NOTE_COLORS`), then its text. `ElementView` wraps it in `<g data-type="note">` with `data-motion` and `data-lifted`, and puts the note's ink (`NoteInk`, clipped with a `<clipPath>` rect of the note) inside the same group.
- `index.css` (from #40) lifts `[data-type='note'][data-lifted]` with `rotate(-2deg) scale(1.03)` and moves and blurs `.note-shadow`; letting go eases back with `--ease-spring` in 360 ms. Under `prefers-reduced-motion: reduce` all board transitions and animations are off and the lift has no transform.
- `Canvas` sets `lifted` for the notes of a running move gesture, from pointer events, so mouse, pen and touch already lift alike.
- Pictures (`picture.ts` / `BoardPicture.tsx`) serialise the same `ElementView` output to SVG and draw it to a canvas; they never pass `lifted`, and they do not carry `index.css`, only the `styles` given to them.
- Note colours are six fixed pastels (`NOTE_COLORS` in `model.ts`). The app has one light scheme (`appearance` spec); a dark scheme is #14, and #109 turns off browsers' forced darkening.
- Several end-to-end tests read `.note-paper` attributes (`x`, `y`, `height`) or its bounding box (`motion.spec.ts`, `collaboration.spec.ts`, `board-screen.spec.ts`).

## Goals / Non-Goals

**Goals:**
- A folded bottom-right corner on every sticky note, on the board and in pictures.
- The corner lifts and settles with the note's existing lift, using transforms only.
- No change to hit testing, text layout, sync, storage or the server.

**Non-Goals:**
- A real 3D page curl or bending the whole paper (WebGL, mesh warping). The curl is suggested by the flap and its shadow.
- A choice of corner, or no corner, per note or per person.
- Folded corners on the to-do list card, shapes or the note swatches in the toolbar.
- A dark scheme for notes; that belongs to #14.

## Decisions

### 1. The paper becomes a path with the corner cut off

`.note-paper` becomes a `<path>` built by a new pure function `notePaper(x, y, w, h, fold)` in `ElementView.tsx` (or a small `note.ts`): the rounded rectangle with radius 5 on three corners and a straight diagonal from `(x + w - fold, y + h)` to `(x + w, y + h - fold)`. `.note-shadow` uses the same outline, offset as today, so no shadow shows outside the cut.

The fold size is `fold = clamp(round(min(w, h) * 0.12), 8, 24)` board units: about 21 on a default note, never so small it looks like a rendering glitch nor so big it covers text. Text layout is unchanged; text is centred with its padding, and the flap is drawn below the text so a word that reaches the corner stays readable.

*Alternative:* keep the `<rect>` and cut the corner with CSS `clip-path: polygon(...)`. Rejected: pictures do not carry `index.css`, and clip paths with basic shapes on SVG elements behave differently across browsers. A path draws the same everywhere and in the exported PNG.

Tests that read `x`, `y` or `height` of `.note-paper` switch to its bounding box (`getBBox()` or the locator's box), which stays the note's full rectangle because the cut runs to the right and bottom edges.

### 2. The flap is its own group, drawn on the paper

Inside the note group, after the paper and before the text, comes `<g class="note-fold">` with:
- `.note-fold-shadow`: the flap triangle offset by about 1.5 units toward the paper's centre, `rgb(17 24 39 / 0.18)`, softly blurred only while lifted (see 3);
- `.note-fold-back`: the triangle `(x + w - fold, y + h)`, `(x + w - fold, y + h - fold)`, `(x + w, y + h - fold)` with small rounding at the tip, filled with the back colour of the note colour.

The back colours are a new `NOTE_BACK_COLORS` map in `model.ts`, next to `NOTE_COLORS`: each note colour mixed with about 12 % of `#111827`, computed once as hex so pictures need no CSS. A unit test checks that each back colour differs from its front by a contrast ratio of at least 1.2 and that dark text (`TEXT_COLOR`) on the back keeps 4.5:1, since text can run over the flap.

Because the colours belong to the note and not to the board, the fold looks the same on the light board today and on a future dark board (#14); where the corner is cut away the board shows through, which reads as a fold on any background.

### 3. Lifting the corner is a transform on the flap

With `[data-lifted]` on the note group, the flap is turned up around its fold line: `.note-fold` gets `transform-box: fill-box` with `transform-origin` at the middle of the diagonal, and the transform `rotate(45deg) scaleX(0.55) rotate(-45deg)` squeezes the flap toward the fold line, which reads as the corner standing up off the paper. `.note-fold-shadow` at the same time moves further onto the paper and blurs (`filter: blur(2px)`, opacity up), so the corner seems to cast a shadow from higher up. Durations and easing are those of the note's lift: 150 ms ease-out on lift, 360 ms `--ease-spring` on settle, so corner and note move as one.

The exact numbers (squeeze, offset, blur) are tuned by eye in the running app and fixed in `index.css` with a comment; the end-to-end test checks only that the flap is transformed while lifted and not after release.

*Alternative:* animate the cut size (`d` of the paper path) to make the dog-ear larger while lifted. Rejected: transitions of `d` are not supported in every browser (Safari), and it would change the paper outline used by the ink clip mid-drag.

### 4. Ink is clipped to the cut paper

`NoteInk`'s `<clipPath>` uses the same `notePaper` outline instead of a rect, so ink never shows where the corner is cut away. The flap lies inside the outline, so ink over the flap stays visible, drawn above it, as on paper. Hit testing keeps the full rectangle: a tap on the cut-away corner still selects the note, which keeps the 44 px touch targets intact.

### 5. Reduced motion, pictures, touch and others

- Reduced motion: the existing rule turns transitions off; the lifted rule for reduced motion also resets `.note-fold` and `.note-fold-shadow` to no transform and no blur.
- Pictures: `BoardPicture` renders notes without `lifted`, so they show the flat fold. Paths and fills are attributes, not CSS, so the PNG matches the board.
- Touch: nothing new; `lifted` already follows the move gesture for every pointer type. An end-to-end case in a touch project checks that the corner lifts during a one-finger drag. Only transforms and opacity change while dragging, which the browser composites without re-layout, so the drag stays as direct as today.
- Others: they receive positions only and see no lift, as today.
- Bin (#44): the crumple and bin keyframes transform the whole note group, fold included; nothing to change.
- Big boards: one extra path and one small group per note; no new animation loop. The lift only runs on the dragged notes.

## Risks / Trade-offs

- [Text reaches into the corner on small notes] → fold capped at 24 and at 12 % of the shorter side; text is drawn above the flap and the back colour keeps 4.5:1 for dark text.
- [Tests and code that expect `.note-paper` to be a `<rect>`] → search for `note-paper` in `src/` and `e2e/` and switch to bounding boxes; covered by running the full suites.
- [The squeeze transform looks odd at extreme aspect ratios] → fold size uses the shorter side; check a very wide and a very tall note by eye.
- [Forced darkening by a browser shifts note colours] → handled for the whole app by #109, not here.
