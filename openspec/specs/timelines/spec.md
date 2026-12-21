# timelines Specification

## Purpose

Timelines on a board (#389): an axis of dates in a scale, with milestones, phases in lanes, sticky notes that belong to a date, and a line on today.

## Requirements

### Requirement: Placing a timeline
An editor SHALL be able to place a timeline with the tool "Timeline" (key Z). A new timeline SHALL run from the first of the current month over six months, in the scale of months, without milestones and phases, in blue, and SHALL be selected.

#### Scenario: Placing a timeline
- **WHEN** an editor chooses Timeline and clicks on the board on 20 December 2026
- **THEN** a timeline from 1 December 2026 to 31 May 2027 in months lies there, selected

### Requirement: Axis and scale
A timeline SHALL show an axis from its start to its end date, both included, with ticks and labels for the units of its scale (days, weeks, months or quarters) and the larger units above them (months for days and weeks, years for months and quarters), formatted in the language shown. Its width SHALL follow from the span and the scale. Each scale SHALL limit the span; choosing a finer scale SHALL shorten the end where needed.

#### Scenario: Changing the scale
- **WHEN** an editor changes a timeline over one year from months to days
- **THEN** it shows days and ends 92 days after its start

### Requirement: Milestones
A timeline SHALL show each milestone as a marker on the axis at its date with its title above. Labels that would overlap SHALL go to rows above each other. On an unlocked timeline, dragging a milestone SHALL change its date by whole days, kept inside the range.

#### Scenario: Dragging a milestone
- **WHEN** an editor drags the milestone "Beta" of a timeline in days by three days to the right
- **THEN** its date is three days later for everybody

### Requirement: Phases
A timeline SHALL show each phase as a bar from its first to its last day in its lane, one of up to eight lanes below the axis, with its title. On an unlocked timeline, dragging a phase SHALL move both its dates by whole days, kept inside the range.

#### Scenario: Moving a phase
- **WHEN** an editor drags a phase from 1 to 14 March by one week
- **THEN** it runs from 8 to 21 March

### Requirement: Notes on a timeline
A single unlocked sticky note let go over a timeline SHALL belong to the date under its middle. The timeline SHALL place its notes in a band below the phases, the middle of each at its date, piled where they would overlap. When the range, scale or place of the timeline changes, its notes SHALL move along. A note dragged off the timeline SHALL be free again.

#### Scenario: Letting a note go
- **WHEN** an editor drags a note onto a timeline over 10 March
- **THEN** the note belongs to 10 March and sits in the band below that date

#### Scenario: Changing the range
- **WHEN** the start of that timeline moves one month earlier
- **THEN** the note still belongs to 10 March and moves to the right along with that date

### Requirement: Moving, copying and deleting a timeline
Moving, copying or deleting a timeline SHALL take its notes along. A copy of a note without its timeline SHALL be a free note.

#### Scenario: Deleting a timeline
- **WHEN** an editor deletes a timeline with two notes
- **THEN** the timeline and both notes are gone, and undo brings all three back

### Requirement: Today's line
A timeline SHALL mark today's date, in the person's own time zone, with a line across its height, when today lies in its range.

#### Scenario: Today in the range
- **WHEN** a timeline runs over this month
- **THEN** a line with the label "Today" marks today's date

### Requirement: Timeline settings
For one selected unlocked timeline, the selection bar SHALL offer its start and end, its scale, and lists of its milestones and phases, in which titles and dates are changed, and entries added and removed. A new milestone SHALL lie on today's date, or on the start when today is outside the range.

#### Scenario: Adding a milestone
- **WHEN** an editor adds a milestone in the settings and names it "Launch"
- **THEN** the milestone "Launch" shows on the axis at today's date

### Requirement: Timelines where a board is shown
Timelines SHALL be drawn in the picture of a board, in PNG and PDF exports and in the time machine. Screen readers SHALL read a timeline's range and the number of its milestones and phases.

#### Scenario: Export
- **WHEN** a board with a timeline is exported as PNG
- **THEN** the picture shows its axis, milestones, phases and notes

### Requirement: Server checks for timelines
The server SHALL store a timeline only with valid dates, an end not before its start, a span of at most 3,660 days, a scale of day, week, month or quarter, at most 100 milestones and 50 phases with unique ids, titles of at most 80 characters on one line, valid dates (a phase not ending before it starts) and lanes from 0 to 7. A note's `dated` field SHALL be kept only as a timeline id and a valid date.

#### Scenario: Too many milestones
- **WHEN** a browser sends a timeline with 101 milestones
- **THEN** the server refuses it as an invalid element
