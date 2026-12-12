## ADDED Requirements

### Requirement: Place of the bin

The bin SHALL lie at the bottom right of the window, at least 44 px large, and SHALL be shown only while an editor drags elements. It SHALL cover no island; where the toolbar lies in that corner, the bin SHALL lie above the toolbar. Screen readers SHALL NOT be offered the bin, as the Delete key is the way to delete without a pointer.

#### Scenario: Toolbar at the bottom

- **WHEN** an editor drags a note on a wide screen with the toolbar at the bottom centre
- **THEN** the bin is shown at the bottom right and covers neither the toolbar nor the history island

#### Scenario: Phone

- **WHEN** an editor drags a note on a phone-sized screen
- **THEN** the bin lies inside the window above the toolbar, is at least 44 px large and covers no island

#### Scenario: Toolbar at the right edge

- **WHEN** an editor who moved the toolbar to the right edge drags a note
- **THEN** the bin is shown at the bottom right and does not cover the toolbar
