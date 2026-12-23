# Proposal

Issue: #402

## Why

Timelines (#389) can only be made and changed on the board. "Make a roadmap for next half year with these milestones" fails, and reading a board gives a timeline without its dates.

## What Changes

- `create_timeline` creates a timeline from its first and last day with milestones, phases and new sticky notes at dates, and lays it out as the app does. Without a scale it takes the finest that shows the span (day up to 92 days, week up to 732, month up to 1830, quarter up to ten years); a scale too fine for the span is refused with the one that fits. A phase without a lane takes the first free one.
- `change_timeline` changes range, scale and colour, adds milestones and phases, changes their title, dates and lane, and removes them by id. With a new range and no scale, the scale stays while it shows the span.
- `put_on_timeline` puts existing and new notes at dates in the range, or takes them off (`off: true`); the timeline is laid out again and its notes lie above it.
- `read_board` gives a timeline's start, end, scale, milestones and phases, and a note's date on a timeline.
- The server lays timelines out with `TimelineLayout`, a port of `timelineLayout.ts`; both check the same cases in `layout-cases/timeline`.
- The assistant gets the day of the request (`<today>`, the server's day in UTC) so that "next quarter" has a meaning; its instructions name timelines. The panel shows "Created a timeline", "Changed the timeline" and "Put 3 sticky notes on the timeline" in eight languages.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: building timelines.
- `mcp-server`: the timeline tools and what reading gives of a timeline.

## Impact

- Backend: new `whiteboard.TimelineLayout` and `mcp.TimelineTools`, entries in `BoardToolCatalog`, `BoardTools.summary`, `AssistantRuns` (instructions, today).
- Frontend: the shared layout cases in `layoutCases.test.ts`; step texts in eight languages.
- No migration.
