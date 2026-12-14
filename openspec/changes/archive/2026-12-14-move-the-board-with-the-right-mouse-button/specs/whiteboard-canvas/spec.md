## MODIFIED Requirements

### Requirement: Infinite canvas with pan and zoom

A board SHALL be a surface without edges. The user SHALL be able to move the view and to zoom between 10 % and 400 %; zooming with the pointer keeps the point under the pointer in place.

#### Scenario: Moving the view

- **WHEN** a user drags the board with the move tool, or with the space bar held, or with the middle or right mouse button, or with two fingers, or scrolls
- **THEN** the view moves and the elements keep their places on the board

#### Scenario: Right drag opens no menu

- **WHEN** a user drags the board with the right mouse button and lets go
- **THEN** the view has moved, and neither the menu of the board nor the browser's menu opens

#### Scenario: Right click still opens the menu

- **WHEN** a user presses and lets go of the right mouse button on an element without moving the pointer
- **THEN** the view stays where it was and the menu of the selection opens

#### Scenario: Zooming at the pointer

- **WHEN** a user zooms with the wheel while holding Ctrl or ⌘, or pinches
- **THEN** the view zooms and the point under the pointer stays under the pointer

#### Scenario: Zoom controls

- **WHEN** a user activates "Zoom in", "Zoom out" or the zoom level
- **THEN** the view zooms one step in or out around its centre, or returns to 100 %

#### Scenario: Pinch on a Mac trackpad in Safari

- **WHEN** a user pinches on a MacBook trackpad over the board in Safari
- **THEN** the board zooms at the fingers, and the page itself keeps its scale
