## ADDED Requirements

### Requirement: History switch in the board settings
While board history is on for the instance, the board settings dialog SHALL show whether history is on for the board. The owner SHALL be able to switch it off and on there; other members SHALL see the state as text. While board history is off for the instance, the dialog SHALL show nothing about history.

#### Scenario: Owner
- **WHEN** the owner opens the settings of a board
- **THEN** a switch "Keep history" shows the board's state and can be changed

#### Scenario: Editor
- **WHEN** an editor opens the settings of a board
- **THEN** the dialog says whether history is kept, without a control to change it

#### Scenario: Off for the instance
- **WHEN** an administrator has switched history off and the owner opens the settings of a board
- **THEN** the dialog shows nothing about history

#### Scenario: Request of a non-owner
- **WHEN** an editor sends a request to switch history off for a board
- **THEN** the request is refused and the setting does not change
