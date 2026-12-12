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
An end of a line that is drawn from or to an element SHALL stay attached to it. An end let go on a docking point SHALL be docked: it stays at the middle of that side while the element is moved or resized. An end let go elsewhere on the element SHALL be attached loosely: it meets the outline on the way towards the other end. An end drawn on the empty board SHALL stay free, unless the arrow was drawn from a docking point. When an attached element is deleted, the line SHALL remain and that end SHALL become free where it was.

#### Scenario: Arrow follows
- **WHEN** an arrow connects two elements and one of them is moved
- **THEN** the arrow still connects their outlines

#### Scenario: Docked end stays on its side
- **WHEN** an arrow is docked at the top of a sticky note and the note is moved below the other end of the arrow
- **THEN** the arrow still meets the middle of the note's top side

#### Scenario: Docked end follows a resize
- **WHEN** a shape with an arrow docked at its right side is made wider
- **THEN** the arrow meets the middle of the new right side

#### Scenario: Marking the docking point
- **WHEN** an editor draws an arrow, or drags an end of a selected arrow, over an element
- **THEN** the element's markers are shown, the one the end would dock to is marked, and the element is marked as the target

#### Scenario: Loose end
- **WHEN** an editor lets an end go on an element away from its docking points
- **THEN** the end is attached loosely and meets the outline as before

#### Scenario: Free end
- **WHEN** an arrow is drawn with the arrow tool from an element, away from its docking points, to the empty board
- **THEN** its start follows the element and its end stays where it was put

#### Scenario: Attached element deleted
- **WHEN** an element with an attached arrow is deleted
- **THEN** the arrow remains with that end at its last place

#### Scenario: Re-attaching
- **WHEN** an editor drags an end of a selected line onto another element
- **THEN** that end is attached to that element, docked if it was let go on a docking point and loosely otherwise

#### Scenario: Duplicating docked arrows
- **WHEN** an editor duplicates two elements together with an arrow docked between them
- **THEN** the copied arrow is docked at the same sides of the copies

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
The server SHALL store every element of a board and SHALL refuse what is not a valid element: an unknown type, missing or non-finite numbers, an unknown colour, a text of more than 10,000 characters, a stroke of more than 5,000 points, more than 5,000 elements on one board, an unknown side of a docked end, or an unknown form of a line. A refusal SHALL not disturb other elements.

#### Scenario: Board survives closing
- **WHEN** a person adds elements, closes the board and opens it again
- **THEN** the elements are there

#### Scenario: Invalid element
- **WHEN** a connection sends an element with an unknown type
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Docked elbow arrow survives closing
- **WHEN** a person adds an elbow arrow docked between two elements, closes the board and opens it again
- **THEN** the arrow is an elbow arrow, docked at the same sides

#### Scenario: Unknown side
- **WHEN** a connection sends a line with an end docked at a side other than top, right, bottom or left
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Side of a free end
- **WHEN** a connection sends a line with a side on an end that is not attached to an element
- **THEN** the server stores the line with that end free and without the side

#### Scenario: Lines from before
- **WHEN** a board holds lines that were stored before lines had a form or docked ends
- **THEN** they are drawn straight and loosely attached, as they were

### Requirement: Docking points on elements
Every sticky note, shape and text SHALL have four docking points: the middles of its top, right, bottom and left sides. Their markers SHALL be shown to an editor just outside these places while the pointer is over the element and while the element is the only one selected. They are not shown to viewers, to several selected elements, or while something is being moved or resized.

#### Scenario: Hovering an element
- **WHEN** an editor with the select tool or the arrow tool moves the pointer over a shape
- **THEN** four markers appear just outside the middle of its four sides, and they go away when the pointer leaves the shape and its markers

#### Scenario: Selected element on a touch screen
- **WHEN** an editor taps a sticky note on a touch screen so that it is the only one selected
- **THEN** its four markers are shown together with its resize handles, and none of them covers another

#### Scenario: Viewer
- **WHEN** a viewer moves the pointer over an element
- **THEN** no markers are shown

#### Scenario: Several selected
- **WHEN** an editor has selected two elements
- **THEN** no markers are shown for them until the pointer is over one of them

#### Scenario: Ellipse and diamond
- **WHEN** an arrow is docked at a side of an ellipse or a diamond
- **THEN** it meets the outline at the shape's top, right, bottom or left tip

### Requirement: Arrows drawn from a docking point
An editor SHALL be able to draw an arrow by dragging from a marker of a docking point, with the select tool as well as with the arrow tool. The start of that arrow SHALL be docked at that point. Its end SHALL be placed like the end of any arrow, except on the empty board, where a connected copy is placed.

#### Scenario: Dragging from a docking point with the select tool
- **WHEN** an editor with the select tool drags from the right marker of a shape onto another shape
- **THEN** an arrow starts at the middle of the first shape's right side and ends at the other shape, the new arrow is selected and the select tool stays chosen

#### Scenario: Connecting two elements
- **WHEN** an editor drags from the bottom marker of one sticky note onto the top marker of another
- **THEN** an arrow connects the middle of the first note's bottom side with the middle of the second note's top side

#### Scenario: One step
- **WHEN** an editor draws an arrow from a docking point and activates "Undo"
- **THEN** the arrow is gone

### Requirement: Connected copy from a docking point
When an arrow drawn from a docking point is let go on the empty board, or a marker is clicked without dragging, a new element of the same kind SHALL be placed at the end of the arrow: the same type, shape, colour, fill and size as the element the arrow starts from, without text. The arrow SHALL be docked at the copy's opposite side. The copy SHALL be selected with its text ready for typing, and all of it SHALL be one step.

#### Scenario: Dragging to the empty board
- **WHEN** an editor drags from the right marker of a blue, filled rectangle and lets go on the empty board
- **THEN** a blue, filled rectangle of the same size without text appears with the middle of its left side where the pointer was let go, the arrow is docked there, and the new rectangle's text can be typed at once

#### Scenario: Where the copy will be
- **WHEN** an editor drags from a marker over the empty board
- **THEN** the outline of the copy is shown where it would be placed, and it goes away while the pointer is over an element

#### Scenario: Click on a marker
- **WHEN** an editor clicks the bottom marker of a sticky note without dragging
- **THEN** a sticky note of the same colour and size appears below it at a fixed distance, centred under it, and an arrow connects the middle of the first note's bottom side with the middle of the new note's top side

#### Scenario: Place already taken
- **WHEN** an editor clicks the right marker of a shape twice
- **THEN** the second copy lies below the first one instead of on top of it, and both copies are connected to the shape

#### Scenario: Tap on a touch screen
- **WHEN** an editor taps a marker of the selected sticky note on a touch screen
- **THEN** a connected copy is placed as with a click

#### Scenario: Undo of a connected copy
- **WHEN** an editor places a connected copy and activates "Undo"
- **THEN** the copy and its arrow are both gone

#### Scenario: Text left empty
- **WHEN** the copy is a text and the editor clicks elsewhere without typing
- **THEN** the copy and its arrow disappear and leave nothing behind, as an empty text does

### Requirement: Straight and elbow lines
A line SHALL be either straight or elbow. An elbow line SHALL run only horizontally and vertically. It leaves and enters a docked end at a right angle to that side, and it does not pass through the elements at its ends unless they overlap. An editor SHALL be able to switch the form of selected lines. A new line SHALL take the form chosen last on the device, and straight before any choice.

#### Scenario: Switching to elbow
- **WHEN** an editor selects a straight arrow between the right side of one shape and the left side of a shape below and to the right of it, and switches it to elbow
- **THEN** the arrow runs right from the first shape, then down, then right into the second shape, and its arrowhead points into the second shape

#### Scenario: Elbow line around its own element
- **WHEN** an elbow arrow is docked at the right side of a shape and its other end lies to the left of that shape
- **THEN** the arrow first leaves to the right and then goes around the shape, not through it

#### Scenario: Elbow line follows
- **WHEN** an element at one end of an elbow arrow is moved
- **THEN** the arrow is routed anew between the same docking points

#### Scenario: Form for the next arrow
- **WHEN** an editor switches an arrow to elbow and then draws a new arrow
- **THEN** the new arrow is an elbow arrow, also after the board is opened again on that device

#### Scenario: Several lines selected
- **WHEN** an editor selects a straight and an elbow line and switches the form
- **THEN** both lines become elbow lines

#### Scenario: Selecting an elbow line
- **WHEN** an editor clicks on any segment of an elbow line
- **THEN** the line is selected, and the handles of its two ends are shown at its start and its end

### Requirement: Sticky notes appear and disappear with motion
A sticky note that is added to an open board SHALL pop in, growing from slightly smaller than its size with a small overshoot, within about a third of a second. A sticky note that is removed SHALL shrink away within about a quarter of a second. This SHALL hold for notes placed or deleted by the person, by undo or redo, and by others. Elements present when the board opens SHALL be shown at once.

#### Scenario: Placing a note
- **WHEN** an editor places a sticky note
- **THEN** the note pops in at its place and is selected and ready for typing without waiting for the animation to end

#### Scenario: Deleting a note
- **WHEN** an editor deletes a selected sticky note
- **THEN** the note shrinks away and is gone from the board afterwards, and it can no longer be selected while it shrinks

#### Scenario: Undo brings a note back
- **WHEN** an editor deletes a note and then undoes that
- **THEN** the note pops in again at its old place

#### Scenario: Opening a board
- **WHEN** a person opens a board that already holds sticky notes
- **THEN** all notes are shown at once without popping in

### Requirement: A dragged sticky note lifts
While an editor drags one or more sticky notes, each dragged note SHALL look lifted: a larger, softer shadow and a slight tilt. When the notes are let go they SHALL settle back to flat with a small spring. Lifting SHALL NOT change where a note ends up.

#### Scenario: Dragging a note
- **WHEN** an editor drags a sticky note
- **THEN** the note shows a larger shadow and a slight tilt while it follows the pointer

#### Scenario: Letting go
- **WHEN** the editor lets go of the dragged note
- **THEN** the note settles flat at the place where it was let go

#### Scenario: Others see no lift
- **WHEN** an editor drags a note
- **THEN** other people on the board see the note glide to its new places without a tilt

### Requirement: Changes not made by the pointer are eased
When undo or redo moves, resizes or recolours an element, the element SHALL move and resize smoothly to its new place and size within about a quarter of a second, and its colour SHALL fade to the new one. Lines attached to it SHALL follow it along the way. Moving and resizing with the person's own pointer or keys SHALL follow without delay.

#### Scenario: Undo of a move
- **WHEN** an editor moves a note and then undoes that
- **THEN** the note glides back to its old place and arrows attached to it follow

#### Scenario: Dragging stays direct
- **WHEN** an editor drags or resizes an element with the pointer
- **THEN** the element follows the pointer without lagging behind

#### Scenario: Changing the colour
- **WHEN** an editor changes the colour of a selected note
- **THEN** the note fades to the new colour

### Requirement: Reduced motion on the board
When the operating system or browser asks for reduced motion, elements on the board SHALL appear, disappear, move, resize and change colour at once, and a dragged note SHALL NOT tilt. Where an element ends up SHALL be the same as with motion.

#### Scenario: Reduced motion requested
- **WHEN** a person whose system asks for reduced motion places, drags, deletes or undoes a sticky note
- **THEN** every change shows at once and no note tilts

### Requirement: Motion keeps big boards smooth
Only elements that are at least partly in view SHALL be animated; others SHALL take their new state at once. When one change touches more elements than the board animates at once, those elements SHALL take their new state at once. Animation SHALL NOT change what is stored, what hit testing finds, or the exported image.

#### Scenario: A change outside the view
- **WHEN** an element outside the visible part of the board is moved by undo or by somebody else
- **THEN** it takes its new place at once and the person who scrolls to it sees it there

#### Scenario: Many elements at once
- **WHEN** somebody moves several hundred elements at once
- **THEN** they take their new places without animation and the board stays responsive

#### Scenario: Export during an animation
- **WHEN** a person exports the board as an image while a note is gliding
- **THEN** the image shows the note at its new place
