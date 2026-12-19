## ADDED Requirements

### Requirement: Text fits on sticky notes

The text of a sticky note SHALL be set in the usual size while it fits. Text that does
not fit SHALL be set smaller, a pixel at a time, down to 10 px; only past that SHALL typing
make the note taller. A note made elsewhere too small for its text SHALL show it smaller
still, inside the note. The size SHALL follow from the note alone, the same for everyone.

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

#### Scenario: Note made elsewhere too small for its text

- **WHEN** the assistant, an import or another tool puts a sticky note on the board whose text does not fit even at the smallest size
- **THEN** the text is drawn smaller still so that it stays inside the note, and grows back when the note is made larger
