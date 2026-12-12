## ADDED Requirements

### Requirement: Buttons to add topics with any pointer
For an editor, the one selected topic SHALL show a button to add a child and, except on the centre, a button to add a sibling, whether the person uses a mouse, a trackpad, a pen or a finger. Hovering a button SHALL name its action and its key.

#### Scenario: Adding a deeper level with a trackpad
- **WHEN** an editor with a trackpad selects a topic below the centre and clicks its button for a child
- **THEN** a child is added one level deeper and opens for typing

#### Scenario: Readers see no add buttons
- **WHEN** a reader selects a topic
- **THEN** no button to add a topic is shown
