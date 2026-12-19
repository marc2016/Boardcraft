## ADDED Requirements

### Requirement: Notes high enough for their text

A sticky note that a tool creates, or whose text or width a tool changes without giving a
height, SHALL be high enough for its text: the text MAY be set smaller down to 10 px, and a
note whose text does not fit even then SHALL be made taller, never lower. Elements of the
same `create_elements` call that were placed below a note that grew and overlap it sideways
SHALL move down by as much. The result SHALL say how many notes were made taller.

#### Scenario: Long text on a new note

- **WHEN** an assistant creates a sticky note of the usual size with a long paragraph
- **THEN** the note is made taller, so that its text is set at 10 px or more

#### Scenario: A column of notes

- **WHEN** an assistant creates two notes one below the other and the upper one grows
- **THEN** the lower one moves down by as much, and a note beside them stays

#### Scenario: Short text

- **WHEN** an assistant creates a note with a few words
- **THEN** it keeps its size

#### Scenario: Changing the text

- **WHEN** an assistant gives an existing note a long text without a height
- **THEN** the note is made taller for it
