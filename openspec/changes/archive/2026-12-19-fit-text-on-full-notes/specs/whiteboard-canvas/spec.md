## ADDED Requirements

### Requirement: Text fits on sticky notes

The text of a sticky note SHALL be set in the usual size while it fits inside the note.
Text that does not fit SHALL be set smaller, in steps of a pixel, until it fits, down to a
smallest size of 10 px. Only text that does not fit at the smallest size SHALL make the
note taller. The size SHALL follow from the note's size and text alone and SHALL be the
same for everyone on the board and in exports.

#### Scenario: Short text

- **WHEN** a sticky note holds a few words
- **THEN** they are set in the usual size

#### Scenario: Note filling up

- **WHEN** an editor types on a sticky note until the text no longer fits at the usual size
- **THEN** the text gets smaller and the note keeps its size

#### Scenario: Too much text

- **WHEN** the text of a sticky note does not fit even at the smallest size
- **THEN** it stays at the smallest size and the note grows taller until it fits

#### Scenario: Making a full note larger

- **WHEN** an editor makes a sticky note with shrunk text larger
- **THEN** its text grows back towards the usual size
