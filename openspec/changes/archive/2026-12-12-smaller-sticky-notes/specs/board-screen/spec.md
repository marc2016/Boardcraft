## ADDED Requirements

### Requirement: Default size of sticky notes in the bar
While only sticky notes are selected, the bar at the selection SHALL offer "Default size". It SHALL give the selected notes the size set for the instance as one step that can be undone, and the device SHALL forget the size remembered from the last resize, so that new notes have the instance size again.

#### Scenario: Back to the default
- **WHEN** an editor who resized a note selects it and activates "Default size"
- **THEN** the note has the size set for the instance and the next note placed with the tool has it too

#### Scenario: Mixed selection
- **WHEN** an editor selects a sticky note and a shape
- **THEN** the bar does not offer "Default size"
