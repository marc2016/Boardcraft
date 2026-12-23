## ADDED Requirements

### Requirement: Shapes high enough for their text

A shape that a tool creates, or whose text, text format, size or kind a tool changes, SHALL be
high enough for its text at the text size, font and weight of its format, as the web app makes
a shape when its text is typed or formatted there, so that it does not change its size when
someone formats it later. A shape SHALL never be made lower.

#### Scenario: Large text in a new shape

- **WHEN** an assistant creates a rectangle of the usual size with a long text at text size `l`
- **THEN** the rectangle is made taller, so that its text fits at that size

#### Scenario: A larger text size

- **WHEN** an assistant gives an existing shape a larger text size, even with a height
- **THEN** the shape is made taller for its text

#### Scenario: Short text

- **WHEN** an assistant creates a shape with a few words
- **THEN** it keeps its size

### Requirement: Room below a shape that grew

Elements of the same `create_elements` call that were placed below a shape that grew for its
text and overlap it sideways SHALL move down by as much, as below a note, and the result SHALL
count the shape among the elements made taller.

#### Scenario: A shape above another

- **WHEN** an assistant creates two shapes one below the other and the upper one grows
- **THEN** the lower one moves down by as much
