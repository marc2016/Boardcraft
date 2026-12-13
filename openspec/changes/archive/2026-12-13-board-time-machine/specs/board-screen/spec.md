## MODIFIED Requirements

### Requirement: Board island
The island at the top left SHALL show the logo as the way back to the overview, and the board's name with a menu: rename, background, timer, history (while history is on for the board), export as image, board settings. For editors it SHALL also show the "Snapping" button. What needs a role SHALL only be offered to that role.

#### Scenario: Back to the overview
- **WHEN** a user activates the logo
- **THEN** the overview is shown

#### Scenario: Menu of the board
- **WHEN** an editor opens the menu at the board's name
- **THEN** it offers "Rename", the background, "Timer", "History", "Export as image" and "Board settings"; a viewer is offered "History", the export and the board settings

#### Scenario: Opening the history
- **WHEN** a member chooses "History" in the menu at the board's name
- **THEN** the time machine of the board is shown

#### Scenario: History switched off
- **WHEN** history is switched off for the instance or for the board and a member opens the menu at the board's name
- **THEN** it offers no "History"

#### Scenario: Snapping button beside the name
- **WHEN** an editor opens a board with a long name on a phone-sized screen
- **THEN** the "Snapping" button stays fully visible beside the name, the name is shortened, and the island covers no other island
