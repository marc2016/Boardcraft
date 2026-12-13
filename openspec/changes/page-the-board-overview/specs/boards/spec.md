## MODIFIED Requirements

### Requirement: Search
The overview SHALL have a search field that narrows the boards of the current view to those whose name contains the typed text, ignoring letter case. In "All boards" the search SHALL include boards inside folders. The search SHALL run on the server, so that it also finds boards that are not loaded yet.

#### Scenario: Narrowing by name
- **WHEN** a user types "plan" into the search field
- **THEN** only boards whose name contains "plan" in any letter case are shown

#### Scenario: Board in a folder is found
- **WHEN** a user searches in "All boards" for a board that lies in a folder
- **THEN** the board is shown

#### Scenario: Nothing found
- **WHEN** no board matches the typed text
- **THEN** the overview says that no board matches

#### Scenario: Board beyond the first page is found
- **WHEN** a user with 100 boards searches for the name of the board worked on longest ago
- **THEN** that board is shown

## ADDED Requirements

### Requirement: Boards a page at a time
The overview SHALL load the boards of a view a page at a time, 48 boards per page, in its order. When a view holds more boards than are shown, the overview SHALL say how many of how many are shown and offer to show more; showing more SHALL add the next page below the boards already shown.

#### Scenario: First page
- **WHEN** a user with 60 boards at the top level opens "All boards"
- **THEN** the 48 boards worked on last are shown, with a note that 48 of 60 boards are shown and a way to show more

#### Scenario: Showing more
- **WHEN** the user then chooses to show more
- **THEN** all 60 boards are shown and the way to show more is gone

#### Scenario: Few boards
- **WHEN** a view holds no more than 48 boards
- **THEN** all of them are shown and nothing offers to show more

#### Scenario: Folder tiles count on the server
- **WHEN** a folder holds 70 boards of the user
- **THEN** its tile says 70 boards, though none of them is loaded

### Requirement: Paging after a change
A new search, another view or another folder SHALL start the overview at the first page again. After the user changes a board or a folder, the overview SHALL show as many boards as before, brought up to date.

#### Scenario: Rename after showing more
- **WHEN** a user shows 96 boards and renames one of them
- **THEN** 96 boards are still shown, with the new name

#### Scenario: New search
- **WHEN** a user who shows 96 boards types into the search field
- **THEN** at most the first 48 matching boards are shown
