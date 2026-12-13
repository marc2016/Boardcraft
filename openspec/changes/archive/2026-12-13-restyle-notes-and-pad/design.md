# Design

## Context

The board's cards (parking lot, timer, table) share one look: a filled shape with rounded corners (radius 12), no frame and a soft shadow offset down by a few units (`note-shadow`). Notes had a radius of 5 and a folded bottom-right corner drawn as two flaps (flat and lifted) whose opacity swapped while dragging, a workaround for WebKit (#136). The pad had square-ish corners (radius 2), framed sheet edges offset right and down, a strip in the note's back colour and a dashed line.

## Decisions

- **Drop the fold entirely** instead of restyling it. It caused the Safari trouble and is what Marc finds odd. `foldSize`, `noteFlap`, `NoteFlap`, `NOTE_BACK_COLORS` and the `.note-fold*` styles go.
- **Radius 10, at most a sixth of the shorter side** (`noteRadius`): close to the cards' 12 while a 96-unit note still looks like paper, not a pill. `notePaper(x, y, w, h)` stays the one source of the outline; the ink clip uses it too.
- **Lifting stays** (tilt, scale, blurred shadow); it carried the "paper" feel before the fold existed.
- **Pad sheets below are drawn straight down** (`PAD_SHEET_EDGE` = 3 per sheet), each as the paper outline in the note colour with a growing dark veil (6 %, 12 %), so they read as edges without lines.
- **Strip** = note colour with a 7 % dark veil, rounded at the top only; its height and role (moves the pad) are unchanged. Three grip dots in its middle hint at "hold here".
- **Faint plus** (`mdiPlus`, 20 % ink) in the middle of the sheet, at most 32 units, tells a pad from a note at a glance and hints at tearing off. It is drawn, not text, so needs no translation.

## Risks

- A pad's drawing now reaches 6 units below its box instead of 8 right and down; bounds and hit testing are unchanged.
