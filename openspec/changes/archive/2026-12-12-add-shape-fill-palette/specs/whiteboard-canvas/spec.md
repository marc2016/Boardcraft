# Spec Delta

## ADDED Requirements

### Requirement: Colours of shapes
A shape SHALL take one of 15 colours that can be told apart: black, grey, white, red, orange, yellow, brown, lime, green, teal, cyan, blue, purple, magenta and pink. Each colour SHALL give the shape a background and an outline that is darker than the background, or for black the same. A shape SHALL be filled or not; one without fill shows only its outline. Black, grey, red, orange, green, blue and purple SHALL draw the same outline as on a line.

#### Scenario: Choosing a colour
- **WHEN** an editor selects a rectangle without fill and chooses "Magenta" from its palette
- **THEN** the rectangle gets a magenta background and a darker magenta outline, for everybody who has the board open

#### Scenario: Several shapes
- **WHEN** an editor selects a rectangle, an ellipse and a diamond and chooses "Teal"
- **THEN** all three are filled teal with a teal outline

#### Scenario: No fill
- **WHEN** an editor chooses "No fill" for a filled blue shape
- **THEN** the background is gone, the blue outline stays and what lies beneath the shape can be seen

#### Scenario: Colours told apart
- **WHEN** the 15 colours are shown side by side at full opacity
- **THEN** no two of them look alike

#### Scenario: Same outline as a line
- **WHEN** a blue shape and a blue arrow are on the board
- **THEN** the outline of the shape and the arrow have the same blue

#### Scenario: Shapes together with other elements
- **WHEN** an editor selects a filled shape and an arrow and chooses "Red" from the seven colours offered for them
- **THEN** both become red, and the shape keeps its fill and its opacity

### Requirement: Opacity of a shape's background
The background of a shape SHALL have one of five opacities: 20 %, 40 %, 60 %, 80 % or 100 %. An editor SHALL be able to set it in these steps only, with the pointer and with the keyboard. What lies beneath a shape SHALL show through its background as far as the opacity allows, while its outline and text stay fully opaque. A shape SHALL keep its opacity while it has no fill.

#### Scenario: Setting the opacity
- **WHEN** an editor sets a filled shape to 40 %
- **THEN** its background is drawn at 40 % and the board and the elements beneath it show through, for everybody who has the board open

#### Scenario: Only in steps
- **WHEN** an editor drags the opacity slider and lets go between 40 % and 60 %
- **THEN** the opacity is the nearer of the two steps

#### Scenario: With the keyboard
- **WHEN** the opacity slider has the focus at 60 % and the editor presses the right arrow key
- **THEN** the opacity becomes 80 %

#### Scenario: One step for undo
- **WHEN** an editor drags the opacity slider of a shape from 100 % to 20 % and activates "Undo"
- **THEN** the shape's background is at 100 % again

#### Scenario: New shape
- **WHEN** an editor draws a new shape and chooses a colour for it
- **THEN** the shape is filled with that colour at 100 %

#### Scenario: Fill given back
- **WHEN** an editor takes the fill away from a shape at 60 % and then chooses a colour for it again
- **THEN** its background is drawn at 60 %

#### Scenario: Exported image
- **WHEN** a member exports a board on which a shape at 40 % lies over a sticky note
- **THEN** the image shows the note through the shape's background

### Requirement: Readable text on a shape
The text in a shape SHALL be written dark or white, whichever has the higher contrast with the shape's background at its opacity on the board. On every colour at every opacity the contrast SHALL be at least 4.5:1. The text SHALL have the same colour while it is being typed.

#### Scenario: Dark background
- **WHEN** a shape with text is black at 100 %
- **THEN** its text is white

#### Scenario: Light background
- **WHEN** a shape with text is yellow at 100 %
- **THEN** its text is dark

#### Scenario: Opacity changes the text
- **WHEN** a black shape with text is set from 100 % to 20 %
- **THEN** its text becomes dark

#### Scenario: Typing on a dark background
- **WHEN** an editor edits the text of a black shape at 100 %
- **THEN** the text is white while it is typed

#### Scenario: Without fill
- **WHEN** a black shape with text has no fill
- **THEN** its text is dark

## MODIFIED Requirements

### Requirement: Connected copy from a docking point
When an arrow drawn from a docking point is let go on the empty board, or a marker is clicked without dragging, a new element of the same kind SHALL be placed at the end of the arrow: the same type, shape, colour, fill, opacity and size as the element the arrow starts from, without text. The arrow SHALL be docked at the copy's opposite side. The copy SHALL be selected with its text ready for typing, and all of it SHALL be one step.

#### Scenario: Dragging to the empty board
- **WHEN** an editor drags from the right marker of a blue, filled rectangle and lets go on the empty board
- **THEN** a blue, filled rectangle of the same size without text appears with the middle of its left side where the pointer was let go, the arrow is docked there, and the new rectangle's text can be typed at once

#### Scenario: Copy of a shape that can be seen through
- **WHEN** an editor clicks the right marker of a magenta shape at 40 % without dragging
- **THEN** the copy is a magenta shape at 40 %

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

### Requirement: Elements are checked and stored by the server
The server SHALL store every element of a board and SHALL refuse what is not a valid element: an unknown type, missing or non-finite numbers, an unknown colour for its type, a text of more than 10,000 characters, a stroke of more than 5,000 points, more than 5,000 elements on one board, an unknown side of a docked end, an unknown form of a line, or an opacity of a shape other than 20, 40, 60, 80 or 100 %. A refusal SHALL not disturb other elements.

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

#### Scenario: Coloured shape survives closing
- **WHEN** a person fills a shape with magenta at 40 %, closes the board and opens it again
- **THEN** the shape is magenta at 40 %

#### Scenario: Colour of a shape on another element
- **WHEN** a connection sends a line in magenta, a colour only shapes have
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Unknown opacity
- **WHEN** a connection sends a shape with an opacity of 50 %
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Shape without opacity
- **WHEN** a connection sends a shape without an opacity
- **THEN** the server stores the shape with an opacity of 20 %

#### Scenario: Shapes from before
- **WHEN** a board holds shapes that were stored before shapes had an opacity
- **THEN** they keep their outline, and a filled one shows its background at 20 %, close to the pale tint it had
