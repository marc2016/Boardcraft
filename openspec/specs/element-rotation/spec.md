# element-rotation Specification

## Purpose

Defines rotation: sticky notes, shapes, free text, icons, emoji and images can be turned to any angle, alone or together with other elements.

## Requirements

### Requirement: Rotating with the handle
When an editor or the owner has selected elements that can be turned, a round rotation handle SHALL be shown above the selection. Dragging it SHALL turn the selection around its centre, following the pointer. Holding Shift SHALL turn in steps of 15°; without Shift, an angle within 4° of a multiple of 90° SHALL snap to it. The turn SHALL be shared with everybody and SHALL be one step that can be undone.

#### Scenario: Tilting a note
- **WHEN** an editor selects a sticky note and drags its rotation handle a little to the right
- **THEN** the note is drawn turned clockwise for everybody, also after reloading

#### Scenario: Steps of 15 degrees
- **WHEN** an editor turns a shape with the handle while holding Shift
- **THEN** the shape's angle is a multiple of 15°

### Requirement: What can be turned
Sticky notes, shapes, free text, icons, emoji and images SHALL be rotatable. The handle SHALL be offered when no selected element is locked and every selected element is rotatable, a pen stroke or a line, with at least one that is not a line. Videos, timers, to-do lists, parking lots, note inboxes and mind-map topics SHALL NOT be turned.

#### Scenario: A timer in the selection
- **WHEN** an editor selects a note and a timer
- **THEN** no rotation handle is shown

### Requirement: Turning several elements
Turning a selection of several elements SHALL turn it as a whole around the centre of its bounds: rotatable elements SHALL turn by the angle and move with it, pen strokes SHALL turn, and the free ends of lines SHALL turn while attached ends follow their elements.

#### Scenario: Turning a note with its ink
- **WHEN** an editor turns a note with a stroke drawn on it
- **THEN** the stroke turns with the note and stays on it

### Requirement: Rotate 90° and Straighten
The context menu of a selection that can be turned SHALL offer "Rotate 90°", which turns it a quarter clockwise, and, when a selected element is turned, "Straighten", which sets the angle of every selected element back to 0.

#### Scenario: Straightening an image
- **WHEN** an editor selects a turned image and activates "Straighten"
- **THEN** the image stands upright again

### Requirement: Rotated elements keep working
A turned element SHALL be hit where it is drawn, SHALL be picked by a selection frame that touches the bounds of its turned outline, and SHALL show its selection frame and resize handles turned. Its text SHALL be typed in a field turned like the element. Pictures and previews of the board SHALL show it turned.

#### Scenario: Clicking a corner
- **WHEN** a person clicks the board just outside a long shape turned by 45°, where its upright box would have been
- **THEN** the shape is not selected

### Requirement: Resizing rotated elements
A turned element alone SHALL be resized along its own sides, with the handle across staying in its place. A selection of several elements with a turned one SHALL offer only the corner handles, which keep the proportions.

#### Scenario: Resizing a turned shape
- **WHEN** an editor drags the right handle of a shape turned by 30°
- **THEN** the shape grows along its own width and its left side stays where it was

### Requirement: Lines at rotated elements
Lines attached to a turned element SHALL meet its turned outline, and lines docked to it SHALL end at its turned docking points.

#### Scenario: A line docked to a turned note
- **WHEN** a line is docked to the right side of a note and the note is turned by 90°
- **THEN** the line ends at the middle of that side, now at the bottom of the note

### Requirement: How the angle is stored
The angle SHALL be stored in the element's data in degrees, clockwise, from 0 up to but not including 360, and SHALL be missing on upright elements. The server SHALL keep a finite number on rotatable types, reduced to that range, and SHALL drop it on other types and drop anything that is not a number.

#### Scenario: An angle out of range
- **WHEN** a browser sends a note with the angle 370
- **THEN** the server stores the note with the angle 10
