## ADDED Requirements

### Requirement: Size of new sticky notes
An administrator SHALL be able to set the size of new sticky notes for the instance, as the side of a square from 96 to 288 board units in steps of 24. Before any change it SHALL be 144. The setting SHALL survive a restart of the server part, SHALL reach members with the board they open, and SHALL not change notes that already exist.

#### Scenario: Changing the size
- **WHEN** an administrator sets the size of new sticky notes to 120 and a member then opens a board without having resized a note on that device
- **THEN** a note the member places is 120 × 120

#### Scenario: Value out of range
- **WHEN** a size of 100 or 400 is sent
- **THEN** it is refused and the setting stays as it was

#### Scenario: Default
- **WHEN** a Boardcraft instance is set up
- **THEN** new sticky notes are 144 × 144
