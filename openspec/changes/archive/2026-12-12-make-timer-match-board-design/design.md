# Design

## Context

A timer element is SVG drawn by `TimerBody` (`TimerView.tsx`) inside the board canvas, with an HTML row of buttons (`TimerControls.tsx`) laid over it that moves and zooms with it. The layout lives in `timerLayout` (`timerReading.ts`). The same SVG is used for pictures of the board (no `LiveTimers` store there). Notes get depth from a second rect with class `note-shadow` that the motion CSS lifts while dragging. Islands are `surface surface-raised` with `--radius` 0.75rem and ghost `IconButton`s.

## Goals / Non-Goals

**Goals:** the timer reads as a sibling of notes and islands; running, paused and ended are told apart at a glance; one end colour for both timers.

**Non-Goals:** new timer features, a different size or default colour, changes to the board timer island beyond its end colour.

## Decisions

- **Card like a note.** Draw a `note-shadow` rect under the card (same offset and colour as notes) and drop the stroke. Corner radius 12 board units, the islands' radius. Fill stays `shapeBackground(color, 20)` so that colours still mean something. Alternative: an island-like 1 px border; rejected because notes, the closer kin on the canvas, have none.
- **Accent colour.** `SHAPE_COLORS[color].stroke`, except white, whose grey stroke would read as disabled: white uses the primary blue. The accent paints the header icon and the progress bar.
- **Header.** `mdiTimerOutline` from `@mdi/js`, the icon of the timer tool, for both modes, drawn as a nested SVG scaled to the label size. The status becomes a chip: a rounded rect behind the text, grey for "Paused", red with white text for "Time's up".
- **Progress.** `TimerReading` gains `progress: number | null`, left ÷ `durationMs` clamped to 0..1, only for a started countdown. The layout reserves a 4-unit bar above the buttons (or at the bottom when the timer is too small for them). Paused uses grey, ended a full red bar.
- **Layout.** Fixed gaps: header, 4 units, time, 6 units, bar, 2 units, buttons. The bar's room is kept also before the start, so that the time does not jump. The time keeps its auto-fit size within that space.
- **Buttons.** Ghost buttons, `h-7 min-w-7 rounded-md`, `hover:bg-black/5`, no border or shadow; start/resume `bg-primary text-primary-foreground`. They stay plain elements (not `Button` with `size=icon`, whose 36 px do not fit the 32-unit row).
- **End signal.** Ended: a red ring rect (stroke 3) over the card with the existing `timer-ended` beat (stroke 3 → 7), still under reduced motion. The island's ended time uses `TIMER_END_COLOR` as background instead of `bg-primary`.

## Risks / Trade-offs

- [Shadow on a tinted card may look heavy at small zoom] → same subtle shadow as notes, which already work at every zoom.
- [Icons cost room on very small timers] → the icon is left out when the timer is narrower than 120 units.
