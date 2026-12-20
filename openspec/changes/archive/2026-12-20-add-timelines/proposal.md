# Proposal

Issue: #389

## Why

Planning on a board often ends in a timeline: phases, milestones, releases. Drawn by hand with lines and notes, it is hard to keep straight when dates move, and every change of the range means moving everything by hand. A timeline element that knows its dates keeps milestones, phases and notes where they belong.

## What Changes

- **New element "Timeline".** A new tool in the toolbar (key `Z`) places a timeline: an axis from a start to an end date in a scale of days, weeks, months or quarters, with labels formatted in the language shown. A new timeline runs over six months from the first of this month, in months.
- **Milestones.** Markers with a title and a date sit above the axis. Dragging one along the axis changes its date, by whole days.
- **Phases.** Optional bars from one date to another, in up to eight lanes below the axis. Dragging one moves both its dates.
- **Notes snap in.** Sticky notes let go on a timeline belong to the date under their middle. The timeline lays them out in a band below the axis, at their date, piled where they would overlap, and moves them along when its range, its scale or its place changes. Notes dragged off it are free again. Copying, moving and deleting a timeline takes its notes along, as for a table.
- **Today.** A line marks today's date, when it lies in the range.
- **Settings.** For one selected timeline the selection bar offers start and end, the scale, the list of milestones and the list of phases, each with title and dates, to add, change and remove.
- **Everywhere a board is shown.** Timelines are drawn in the board picture, the PNG and PDF export and the time machine, and read out to screen readers.
- **Checked by the server.** The server keeps only valid dates, a span of at most ten years, at most 100 milestones and 50 phases, titles of at most 80 characters, and a note's date only as a well-formed reference.

## Capabilities

### New Capabilities

- `timelines`: the timeline element: placing one, its axis and scale, milestones, phases, notes sorted to a date, today's line, the settings and the server's checks.

### Modified Capabilities

None. The toolbar entry and its key are part of the new capability.

## Impact

- Frontend `frontend/src/whiteboard/`: element type `timeline` and `NoteData.dated` in `model.ts`; new modules `timelineLayout.ts` (dates, axis, layout) and `timelines.ts` (placing, settling notes, settings); drawing in `ElementView.tsx`; dragging milestones and phases in `Canvas.tsx`; the store lays out touched timelines at the end of a step like tables; `ink.ts` carries a timeline's notes; settings in the selection bar; toolbar entry; texts in all eight languages.
- Backend: `ElementCheck` learns `timeline` and the `dated` field of notes; `LockCheck` treats a note's date and a timeline's size as placing; `BoardFiles` knows the type.
- Not in this change: creating timelines through the assistant and the MCP tools (own issue).
- Tests: `ElementCheckTests`, unit tests of the layout, component tests and an end-to-end test.
