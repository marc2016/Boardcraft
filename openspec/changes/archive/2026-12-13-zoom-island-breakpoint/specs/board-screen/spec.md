## MODIFIED Requirements

### Requirement: Zoom island apart from the toolbar
With the toolbar at the bottom, the island "History and zoom" SHALL lie in the bottom left corner only where the window is at least 1412 px wide, and at the top left below the island of the board otherwise, so that it never lies on the toolbar.

#### Scenario: Window just too narrow
- **WHEN** the window is 1411 px wide and the toolbar is at the bottom
- **THEN** the island lies at the top and no island lies on another
