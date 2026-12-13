## ADDED Requirements

### Requirement: Showing everything
The island "History and zoom" SHALL offer a button "Show everything", also on narrow screens, that zooms and moves the view so that every element of the board is in view, at 100 % at most, as when the board is first opened. Shift+1 on the board SHALL do the same.

#### Scenario: Back to the overview
- **WHEN** a person who has scrolled far away presses "Show everything"
- **THEN** every element of the board is in the window

#### Scenario: By key
- **WHEN** a person presses Shift+1 on the board
- **THEN** every element of the board is in the window

### Requirement: Minimap apart from the island
When the minimap is shown, it SHALL be stacked beside the island "History and zoom" with a gap, so that the two never lie on each other, whether the island is at the top or at the bottom of the window.

#### Scenario: Apart from the island
- **WHEN** the minimap is shown, with the island at the top or at the bottom of the window
- **THEN** the overview and the island do not overlap

### Requirement: Zoom island apart from the toolbar
With the toolbar at the bottom, the island "History and zoom" SHALL lie in the bottom left corner only where the window is at least 1344 px wide, and at the top left below the island of the board otherwise, so that it never lies on the toolbar.

#### Scenario: Window just too narrow
- **WHEN** the window is 1343 px wide and the toolbar is at the bottom
- **THEN** the island lies at the top and no island lies on another
