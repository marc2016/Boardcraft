# Design

## Context

Tables (#188) brought notes that belong to a container: a note names its cell (`NoteData.cell`), the table holds only its structure, and the store lays out every touched table at the end of a step, so that all browsers compute the same places. A timeline works the same way, with a date in place of a cell.

## Goals / Non-Goals

**Goals:**
- Dates, not positions, are the truth: changing the range or the scale moves milestones, phases and notes along.
- Dragging a milestone or a phase is one gesture, also on touch.
- Everything is editable without typing on the board: the settings hold all titles and dates.

**Non-Goals:**
- Dependencies between phases, recurring dates, time of day, or a free width independent of the scale.
- Assistant and MCP tools for timelines (own issue).

## Decisions

### 1. Data

`timeline` holds `x`, `y`, `w`, `h`, `start` and `end` (ISO dates `YYYY-MM-DD`, end inclusive), `scale` (`day`, `week`, `month`, `quarter`), `color` (a shape colour, blue by default), `milestones` (`{id, title, date}`) and `phases` (`{id, title, from, to, lane}`, lane 0 to 7). `w` and `h` follow from the layout and are written by it, as for a table. A note on a timeline carries `dated: {timeline, date}`; a note is in a table or on a timeline, never both.

### 2. Scale and size

Each scale has a fixed width per day: 48 for days, 16 for weeks, 5 for months, 2 for quarters, so that a unit is about 110 to 180 wide. The width is the span times that, plus a margin on both sides; the scale limits the span (days: 92, weeks: 732, months: 1,830, quarters: 3,660 days), and choosing a finer scale shortens the end when it has to. Dates sit in the middle of their day.

### 3. Layout from top to bottom

Milestone labels in rows (a label goes to the first row where it does not overlap one before it), the axis with ticks and labels in two tiers (days under months, weeks under months, months under years, quarters under years), the phase lanes, and a band for notes. A note's middle sits at its date, kept inside the box; notes are dropped from the top of the band and rest on the notes below them where they overlap, sorted by date and then id. Without notes the band keeps room for one note, so there is somewhere to let one go. The height follows.

### 4. Gestures

A press on a milestone or a phase of an unlocked timeline starts a drag that changes its dates by whole days, kept inside the range; a press without a drag selects the timeline. Elsewhere the timeline is moved like any element. Notes let go over a timeline are dated at the day under their middle; dragged within it, they change their date; let go elsewhere, they leave it. A table under the pointer wins over a timeline.

### 5. Today

Today is the person's local date. The line is drawn at render time and not stored.

## Risks / Trade-offs

- A long span in a fine scale makes a very wide element; the span limits per scale keep it below 12,000 units.
- Notes in a busy month pile high; the band grows downwards, which is readable and predictable.
