## ADDED Requirements

### Requirement: Preview for boards that arrive whole
A board that has content but no preview picture yet, such as an imported board or one made from a template, SHALL get its picture when an editor or owner first opens it, without a change. Empty boards keep the placeholder; viewers and guests make no picture.

#### Scenario: Preview of an imported board
- **WHEN** a person imports a board file, opens the new board without changing anything and goes back to the overview
- **THEN** the tile shows a picture of the imported board

#### Scenario: Viewer opens a board without picture
- **WHEN** a viewer opens a board with content that has no picture
- **THEN** no picture is stored
