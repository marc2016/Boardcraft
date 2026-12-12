## MODIFIED Requirements

### Requirement: Double tap edits text
A double tap on a sticky note, a shape or a text with the select tool SHALL start editing its text, as a double click does. A double tap on a line or its label SHALL start editing the line's label. Two taps count as a double tap when they hit the same element within 300 ms and lie no more than 24 px apart.

#### Scenario: Double tap on a note
- **WHEN** an editor taps a sticky note twice quickly
- **THEN** the note is selected and its text is being edited with the caret at its end

#### Scenario: Two slow taps
- **WHEN** an editor taps a note, waits a second and taps it again
- **THEN** the note stays selected and its text is not being edited

#### Scenario: Double tap on an arrow
- **WHEN** an editor taps an arrow twice quickly
- **THEN** the arrow is selected, its label is being edited and the on-screen keyboard opens
