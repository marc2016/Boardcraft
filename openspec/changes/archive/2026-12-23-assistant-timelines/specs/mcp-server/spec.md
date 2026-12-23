## ADDED Requirements

### Requirement: Timelines over MCP
The tools `create_timeline`, `change_timeline` and `put_on_timeline` SHALL create and change timelines with milestones, phases and notes at dates, with the scope `boards:write`, and lay them out as the app does. `read_board` SHALL give a timeline's range, scale, milestones and phases, and a note's date on a timeline.

#### Scenario: Notes at one date
- **WHEN** an assistant creates a timeline with two notes at the same date
- **THEN** the notes lie one above the other inside the timeline, and reading the board gives both that date

#### Scenario: A scale too fine
- **WHEN** an assistant sets the scale `day` on a timeline of ten months
- **THEN** the call fails naming `week` as the finest scale that shows it, and nothing changes

#### Scenario: Outside the range
- **WHEN** an assistant puts a note at a date after the timeline's end
- **THEN** the call fails saying that the date is outside the timeline
