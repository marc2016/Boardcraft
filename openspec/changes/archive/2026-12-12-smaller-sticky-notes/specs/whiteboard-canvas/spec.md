## ADDED Requirements

### Requirement: Size of new sticky notes
A new sticky note placed with the tool, dragged out of its flyout, or made as the connected note of an image, a timer or a to-do list SHALL have the size the person last gave a single sticky note by resizing it on that device, and otherwise the size set for the instance. The device SHALL remember the last size for every board and across reloads. Duplicates and connected copies of a note SHALL keep the size of the note they copy.

#### Scenario: Default size
- **WHEN** an editor who never resized a note on the device places a sticky note
- **THEN** it has the size set for the instance

#### Scenario: Size remembered
- **WHEN** an editor resizes a sticky note to 192 × 120 and then places a sticky note on another board
- **THEN** the new note is 192 × 120

#### Scenario: Existing notes unchanged
- **WHEN** a board holding 168 × 168 notes is opened after the default became smaller
- **THEN** those notes keep their size
