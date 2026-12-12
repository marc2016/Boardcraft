# Spec Delta

## MODIFIED Requirements

### Requirement: Editing elements

An editor SHALL be able to select one or several elements, move them, resize them, delete them, duplicate them, change their colour and change their order. Viewers SHALL not be able to change anything.

#### Scenario: Selecting

- **WHEN** an editor clicks an element, then Shift-clicks further elements, or ⌘-clicks them on a Mac, or Ctrl-clicks them on Windows or Linux, or drags a frame over the empty board
- **THEN** these elements are selected and marked

#### Scenario: Taking an element out of the selection

- **WHEN** an editor Shift-clicks, ⌘-clicks on a Mac or Ctrl-clicks on Windows or Linux an element that is already selected
- **THEN** that element is no longer selected, the others stay selected, and nothing moves

#### Scenario: Adding with a frame

- **WHEN** an editor holds Shift, or ⌘ on a Mac, or Ctrl on Windows or Linux, and drags a frame over the empty board
- **THEN** the elements the frame touches are added to the elements already selected

#### Scenario: Ctrl-click on a Mac

- **WHEN** an editor on a Mac holds Ctrl and clicks an element
- **THEN** the menu of the selection opens as with a right click, and the click does not add or take out an element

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
