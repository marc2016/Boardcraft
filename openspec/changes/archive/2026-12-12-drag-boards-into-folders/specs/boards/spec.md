## ADDED Requirements

### Requirement: Dragging boards into folders
In the overview, a board tile SHALL be draggable with a mouse onto a folder tile, which files the board in that folder, and from inside a folder onto "All boards" in the path or in the sidebar, which moves it back to the top level. A target SHALL show while a board is dragged over it. The menu entry "Move to folder" SHALL stay as the way without dragging.

#### Scenario: Into a folder
- **WHEN** a user drags the tile of "Roadmap" onto the folder tile "Clients"
- **THEN** "Roadmap" is no longer at the top level, the folder tile counts one board more, and opening "Clients" shows it

#### Scenario: Out of a folder
- **WHEN** a user in the folder "Clients" drags the tile of "Roadmap" onto "All boards" in the sidebar
- **THEN** "Roadmap" is shown at the top level again

#### Scenario: Dropped where it is
- **WHEN** a user drops a board on the folder it is already in
- **THEN** nothing changes
