# whiteboard-canvas Specification

## Purpose

Defines what can be put on a board and how it is worked on: sticky notes, shapes, text, pen strokes and attached arrows, selecting, moving, resizing and ordering them, the view, undo and redo, the background and the export as an image.

## Requirements

### Requirement: Infinite canvas with pan and zoom
A board SHALL be a surface without edges. The user SHALL be able to move the view and to zoom between 10 % and 400 %; zooming with the pointer keeps the point under the pointer in place.

#### Scenario: Moving the view
- **WHEN** a user drags the board with the move tool, or with the space bar held, or scrolls
- **THEN** the view moves and the elements keep their places on the board

#### Scenario: Zooming at the pointer
- **WHEN** a user zooms with the wheel while holding Ctrl or ⌘, or pinches
- **THEN** the view zooms and the point under the pointer stays under the pointer

#### Scenario: Zoom controls
- **WHEN** a user activates "Zoom in", "Zoom out" or the zoom level
- **THEN** the view zooms one step in or out around its centre, or returns to 100 %

### Requirement: Elements
A user with the role editor or owner SHALL be able to create sticky notes in six colours, the shapes rectangle, ellipse and diamond, text, freehand strokes, and lines with or without arrowheads. Sticky notes and shapes SHALL carry text that wraps inside them.

#### Scenario: Placing a sticky note
- **WHEN** an editor chooses the sticky-note tool and a colour and clicks on the board
- **THEN** a sticky note in that colour appears at that place and its text can be typed at once

#### Scenario: Drawing a shape
- **WHEN** an editor chooses a shape and drags on the board
- **THEN** the shape spans the dragged area; a click without dragging places it in a standard size

#### Scenario: Writing text
- **WHEN** an editor chooses the text tool, clicks on the board and types
- **THEN** the text stands at that place; leaving it empty leaves nothing behind

#### Scenario: Drawing freehand
- **WHEN** an editor draws with the pen tool
- **THEN** a smooth stroke follows the pointer

#### Scenario: Editing text
- **WHEN** an editor double-clicks a sticky note, a shape or a text, or presses Enter while it is selected
- **THEN** its text can be edited in place, and the change is kept when the editor clicks elsewhere or presses Escape

### Requirement: Arrows bind to elements
An end of a line that is drawn from or to an element SHALL stay attached to it: the line follows when the element is moved or resized and meets its outline. An end drawn on the empty board stays free. When an attached element is deleted, the line SHALL remain and that end SHALL become free where it was.

#### Scenario: Arrow follows
- **WHEN** an arrow connects two elements and one of them is moved
- **THEN** the arrow still connects their outlines

#### Scenario: Free end
- **WHEN** an arrow is drawn from an element to the empty board
- **THEN** its start follows the element and its end stays where it was put

#### Scenario: Attached element deleted
- **WHEN** an element with an attached arrow is deleted
- **THEN** the arrow remains with that end at its last place

#### Scenario: Re-attaching
- **WHEN** an editor drags an end of a selected line onto another element
- **THEN** that end is attached to that element

### Requirement: Editing elements
An editor SHALL be able to select one or several elements, move them, resize them, delete them, duplicate them, change their colour and change their order. Viewers SHALL not be able to change anything.

#### Scenario: Selecting
- **WHEN** an editor clicks an element, Shift-clicks further elements or drags a frame over the empty board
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

### Requirement: Undo and redo per person
The board SHALL let a person take back their own steps and repeat them, without taking back what others did. A step is what one gesture or one action changed.

#### Scenario: Undo and redo
- **WHEN** an editor moves an element, activates "Undo" and then "Redo"
- **THEN** the element returns to where it was and then to where it was moved

#### Scenario: Others' steps stay
- **WHEN** two people each add an element and one of them activates "Undo"
- **THEN** only that person's element disappears

#### Scenario: Undo of a deletion
- **WHEN** an editor deletes an element with an attached arrow and activates "Undo"
- **THEN** the element is back and the arrow is attached to it again

### Requirement: Background of a board
A board SHALL have one of two backgrounds, the drafting-board grid or a plain white surface, which is the same for everybody on it. An editor or the owner SHALL be able to change it; new boards have the grid.

#### Scenario: Changing the background
- **WHEN** an editor chooses "Plain" as background
- **THEN** the board shows a white surface for everybody who has it open or opens it later

### Requirement: Export as image
A member SHALL be able to download a board as a PNG image that shows all its elements on its background.

#### Scenario: Export
- **WHEN** a member chooses "Export as image"
- **THEN** a PNG named after the board is downloaded that shows all elements, with text in the app's typeface

#### Scenario: Empty board
- **WHEN** a board has no elements
- **THEN** exporting is not offered

### Requirement: Elements are checked and stored by the server
The server SHALL store every element of a board and SHALL refuse what is not a valid element: an unknown type, missing or non-finite numbers, an unknown colour, a text of more than 10,000 characters, a stroke of more than 5,000 points, or more than 5,000 elements on one board. A refusal SHALL not disturb other elements.

#### Scenario: Board survives closing
- **WHEN** a person adds elements, closes the board and opens it again
- **THEN** the elements are there

#### Scenario: Invalid element
- **WHEN** a connection sends an element with an unknown type
- **THEN** the server answers with a refusal and stores nothing
