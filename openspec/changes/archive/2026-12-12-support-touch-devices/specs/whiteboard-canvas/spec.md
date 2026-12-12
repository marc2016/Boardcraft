# Spec Delta

## MODIFIED Requirements

### Requirement: Infinite canvas with pan and zoom

A board SHALL be a surface without edges. The user SHALL be able to move the view and to zoom between 10 % and 400 %; zooming with the pointer keeps the point under the pointer in place.

#### Scenario: Moving the view

- **WHEN** a user drags the board with the move tool, or with the space bar held, or with two fingers, or scrolls
- **THEN** the view moves and the elements keep their places on the board

#### Scenario: Zooming at the pointer

- **WHEN** a user zooms with the wheel while holding Ctrl or ⌘, or pinches
- **THEN** the view zooms and the point under the pointer stays under the pointer

#### Scenario: Zoom controls

- **WHEN** a user activates "Zoom in", "Zoom out" or the zoom level
- **THEN** the view zooms one step in or out around its centre, or returns to 100 %

### Requirement: Editing elements

An editor SHALL be able to select one or several elements, move them, resize them, delete them, duplicate them, change their colour and change their order. Viewers SHALL not be able to change anything.

#### Scenario: Selecting

- **WHEN** an editor clicks an element, Shift-clicks further elements or drags a frame over the empty board
- **THEN** these elements are selected and marked

#### Scenario: Selecting by finger

- **WHEN** an editor taps an element on a touch screen, turns on "Select several" and taps further elements, or drags a frame over the empty board with one finger
- **THEN** these elements are selected and marked

#### Scenario: Moving and resizing

- **WHEN** an editor drags selected elements or a handle of the selection
- **THEN** the elements move or change their size, text wraps anew, and attached lines follow

#### Scenario: Duplicate, order, colour and delete

- **WHEN** an editor uses the bar at the selection or the matching key
- **THEN** the selection is duplicated beside itself, brought to the front, sent to the back, shown in the chosen colour, or deleted

#### Scenario: Moving with the keyboard

- **WHEN** an editor presses an arrow key while elements are selected
- **THEN** they move a small step, and a larger one with Shift

#### Scenario: Viewer

- **WHEN** a viewer opens a board
- **THEN** the board can be moved and zoomed, and no tool or action that changes it is offered
