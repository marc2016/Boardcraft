# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
