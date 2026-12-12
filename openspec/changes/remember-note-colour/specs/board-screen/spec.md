## ADDED Requirements

### Requirement: Sticky-note colour is kept on the device
The colour chosen last in the flyout of the sticky note, by choosing it or by dragging a note of that colour out, SHALL be the colour of the next sticky note. The device SHALL remember it for every board and across reloads. Before any choice, notes SHALL be yellow.

#### Scenario: Kept across a reload
- **WHEN** an editor chooses pink in the flyout of the sticky note and reloads the page
- **THEN** the flyout shows pink as chosen and the next note placed with the tool is pink

#### Scenario: Kept on another board
- **WHEN** an editor chooses blue on one board and then opens another board on the same device
- **THEN** the next note on the other board is blue

#### Scenario: Taken from a drag
- **WHEN** an editor drags a green note out of the flyout onto the board
- **THEN** the next note placed with the tool is green

#### Scenario: First time on a device
- **WHEN** a person opens a board for the first time on a device
- **THEN** the flyout shows yellow as chosen
