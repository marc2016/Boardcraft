## ADDED Requirements

### Requirement: Switching the Miro import off

The administration SHALL have a switch for the import of Miro boards, on by default. It SHALL also show whether a Miro app is configured for connecting with Miro. While the import is off, nobody SHALL be able to start a Miro import.

#### Scenario: Switching off

- **WHEN** an administrator switches the Miro import off
- **THEN** "Import from Miro" disappears from the board overview and the server refuses new Miro imports

#### Scenario: Default

- **WHEN** an administrator has never changed the switch
- **THEN** the Miro import is on
