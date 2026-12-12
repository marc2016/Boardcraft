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

### Requirement: Straight and elbow lines

A line SHALL be straight, elbow or curved. An elbow line SHALL run only horizontally and vertically. It leaves and enters a docked end at a right angle to that side, and it does not pass through the elements at its ends unless they overlap. An editor SHALL be able to switch the form of selected lines. A new line SHALL take the form chosen last on the device, and straight before any choice.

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

- **WHEN** an editor selects a straight and an elbow line and switches the form to curved
- **THEN** both lines become curved lines

#### Scenario: Selecting an elbow line

- **WHEN** an editor clicks on any segment of an elbow line
- **THEN** the line is selected, and the handles of its two ends are shown at its start and its end

### Requirement: Colour and width of the pen
While the pen tool is chosen, an editor SHALL be able to choose the colour of new strokes from the seven ink colours and their width from fine, medium and bold, or the highlighter. A new stroke SHALL take the choice. The choice SHALL be kept on the device for every board, and before any choice the pen SHALL draw black and medium, as wide as strokes were before.

#### Scenario: Choosing before drawing
- **WHEN** an editor chooses the pen tool, picks red and bold in the flyout next to the toolbar and draws
- **THEN** the new stroke is red and bold, and red and bold are marked as chosen in the flyout

#### Scenario: Default without a choice
- **WHEN** an editor on a device where the pen was never set up draws with the pen tool
- **THEN** the stroke is black and medium, as before this change

#### Scenario: Choice kept on the device
- **WHEN** an editor picks blue and fine, then opens another board on the same device, or the same board again later
- **THEN** the pen still draws blue and fine there

#### Scenario: Flyout only with the pen
- **WHEN** an editor switches from the pen tool to another tool
- **THEN** the pen flyout is no longer shown

### Requirement: Highlighter strokes
A highlighter stroke SHALL be wide and see-through in its colour, so that elements below it stay readable. It SHALL be selected, moved, recoloured, duplicated, deleted and exported like any other stroke, and SHALL look the same to everybody who has the board open.

#### Scenario: Highlighting text
- **WHEN** an editor chooses the highlighter in orange and draws across the text of a shape
- **THEN** a wide orange band lies over the text and the text remains readable through it

#### Scenario: Seen by others and after reopening
- **WHEN** an editor draws a highlighter stroke, and another person has the board open or the board is opened again later
- **THEN** the stroke is see-through and wide there too

#### Scenario: Strokes from before
- **WHEN** a board holds strokes that were drawn before highlighter strokes existed
- **THEN** they are drawn as normal, solid strokes

#### Scenario: Invalid highlighter field
- **WHEN** a client sends a pen stroke whose highlighter field is not true or false
- **THEN** the server refuses that element and the other elements stay untouched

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

### Requirement: Snapping to the grid

While "Snap to grid" is on and the board shows the grid, an element SHALL snap to the fine lines of the grid, every 24 board units, at every zoom. What is moved or placed snaps with the top left corner of its bounds, what is resized with the dragged edges, and a shape being drawn with both corners. Snapping to another element on the same axis SHALL take precedence.

#### Scenario: Moving onto the grid

- **WHEN** an editor drags a sticky note so that its top left corner would end 10 units right of and 5 units below a crossing of grid lines, with no other element nearby
- **THEN** the note's top left corner lies on that crossing

#### Scenario: Resizing to the grid

- **WHEN** an editor drags the right handle of a shape to a point 7 units left of a grid line
- **THEN** the shape's right edge lies on that grid line and its left edge stays where it was

#### Scenario: Drawing a shape

- **WHEN** an editor draws a rectangle from near one grid crossing to near another
- **THEN** the rectangle spans exactly between the two crossings

#### Scenario: Placing with a click

- **WHEN** an editor places a sticky note, a shape or a text with a click
- **THEN** its top left corner lies on the grid crossing nearest to where it would lie without snapping

#### Scenario: Plain background

- **WHEN** an editor moves a note on a board with the plain background
- **THEN** it does not snap to a grid

#### Scenario: Snapping switched off

- **WHEN** "Snap to grid" is off and an editor moves a note
- **THEN** the note ends exactly where it was dragged

### Requirement: Snapping to other elements

While "Snap to elements" is on and an element is moved, resized or drawn, its left edge, horizontal centre and right edge SHALL snap to those of another element in the window within 8 pixels of the screen, and likewise its top edge, vertical centre and bottom edge. The nearest match on each axis wins. Notes, shapes, text and pen strokes count as neighbours; lines and the elements being dragged do not.

#### Scenario: Lining up with a neighbour

- **WHEN** an editor drags a shape so that its top edge comes within 5 screen pixels of the top edge of a sticky note further to the right
- **THEN** the shape's top edge lies exactly on the line of the note's top edge

#### Scenario: Centres

- **WHEN** an editor drags a note so that its horizontal centre comes close to the horizontal centre of a shape above it
- **THEN** the note is centred under the shape

#### Scenario: Both axes at once

- **WHEN** an editor drags an element near a spot where its left edge lines up with one element and its bottom edge with another
- **THEN** it snaps on both axes

#### Scenario: Resizing to a neighbour

- **WHEN** an editor drags the bottom handle of a shape close to the bottom edge of a note beside it
- **THEN** the shape's bottom edge lies on the line of the note's bottom edge

#### Scenario: Too far away

- **WHEN** an editor drags an element whose edges stay more than 8 screen pixels from every edge and centre of the others
- **THEN** it does not snap to an element

#### Scenario: Several elements dragged together

- **WHEN** an editor drags three selected elements together
- **THEN** the box around the three snaps, and the three keep their places to each other

### Requirement: Guide lines while snapping

While an element is snapped to another element, a subtle guide line SHALL be drawn along the shared edge or centre, from the dragged element to the farthest element it is lined up with on that line. Guide lines SHALL be one screen pixel wide at every zoom, shown only to the person dragging, and gone when the pointer lets go. Snapping to the grid draws no guide line.

#### Scenario: Guide line appears

- **WHEN** an editor drags a shape until its top edge snaps to the top edge of a note
- **THEN** a thin line runs along that edge from the shape to the note

#### Scenario: Several neighbours on one line

- **WHEN** the left edges of two notes lie on one line and an editor drags a shape onto that line
- **THEN** one guide line runs along it from the shape to the farther of the two notes

#### Scenario: Guide line goes away

- **WHEN** the editor lets go of the shape
- **THEN** the guide line is gone

#### Scenario: Others see no guide line

- **WHEN** one person drags an element so that it snaps
- **THEN** the others on the board see the element move but no guide line

### Requirement: Dragging without snapping

Holding Alt (⌥ on a Mac) while dragging SHALL leave out snapping to the grid and to elements for as long as it is held, without changing the switches. Moving with the arrow keys SHALL not snap, and neither SHALL drawing with the pen, placing the ends of lines and arrows, or placing connected copies.

#### Scenario: Holding Alt

- **WHEN** an editor drags a note with Alt held to a place next to a grid line and the edge of another element
- **THEN** the note ends exactly where it was dragged and no guide line is shown

#### Scenario: Letting go of Alt during the drag

- **WHEN** the editor lets go of Alt while still dragging
- **THEN** the note snaps again

#### Scenario: Arrow keys

- **WHEN** an editor moves a selected note with an arrow key
- **THEN** it moves by the usual step and does not snap

### Requirement: Aligning elements

An editor SHALL be able to align two or more selected elements left, to their horizontal centres, right, top, to their vertical centres or bottom. Each element moves only along the one axis, to the matching edge or centre of the box around the selection. A line attached to an element at either end SHALL take no part and follow what it is attached to. Aligning SHALL be one step and SHALL not snap.

#### Scenario: Align left

- **WHEN** an editor selects three notes at different horizontal places and aligns them left
- **THEN** all three have the left edge of the leftmost one, and none of them has moved up or down

#### Scenario: Align to vertical centres

- **WHEN** an editor selects a tall shape and a small note beside it and aligns them to their vertical centres
- **THEN** both have their centre on the middle line of the box around them, and neither has moved sideways

#### Scenario: Attached arrow follows

- **WHEN** an editor aligns two shapes that an arrow connects, with the arrow selected too
- **THEN** the shapes are aligned and the arrow still connects them

#### Scenario: One step

- **WHEN** an editor aligns four elements and activates "Undo"
- **THEN** all four are back where they were

### Requirement: Distributing elements

An editor SHALL be able to distribute three or more selected elements horizontally or vertically. The first and the last element along that axis stay in place, and the others move along the axis only, so that the gaps between neighbours are equal, within one board unit. Elements are taken in the order of their centres along the axis. Lines attached at either end take no part. Distributing SHALL be one step and SHALL not snap.

#### Scenario: Distribute horizontally

- **WHEN** an editor selects three notes in a row with gaps of 20 and 100 units and distributes them horizontally
- **THEN** the outer two stay where they are, the middle one moves sideways only, and both gaps are 60 units

#### Scenario: Different sizes

- **WHEN** an editor distributes a wide shape, a small note and a text vertically
- **THEN** the empty space between each pair of neighbours is the same

#### Scenario: Overlapping elements

- **WHEN** the selected elements overlap so much that there is no room between them
- **THEN** they are still spaced with equal gaps, which may be negative, and the outer two stay in place

#### Scenario: Two elements

- **WHEN** only two elements are selected
- **THEN** distributing is not available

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

### Requirement: Heads at both ends of a line

An editor SHALL be able to choose the head of the start and the head of the end of selected lines separately, each either none or one of the kinds of heads. The choice SHALL apply to all selected lines as one step that can be undone. A line SHALL show the chosen heads on the board, in the overview picture and in the exported image.

#### Scenario: Head at the start

- **WHEN** an editor selects an arrow with a head at its end and chooses an arrow for its start
- **THEN** the line has a head at both ends

#### Scenario: No head at all

- **WHEN** an editor selects an arrow and chooses none for its end
- **THEN** the line has no head and is called a line, not an arrow

#### Scenario: Several lines selected

- **WHEN** an editor selects two lines with different heads at their start and chooses a circle for the start
- **THEN** both lines start with a circle, and one "Undo" brings back both heads they had

#### Scenario: Heads in the export

- **WHEN** a board holds a line with a diamond at its start and an open arrow at its end and is exported as an image
- **THEN** the image shows the diamond and the open arrow

### Requirement: Kinds of heads

A head SHALL be one of: arrow (a filled triangle), open arrow, circle, diamond, bar or crow's foot. A head SHALL point along the line where it ends, have the line's colour, grow with the line's width and be drawn solid on any line style.

#### Scenario: Head on a curved line

- **WHEN** a curved line enters the left side of a shape with an arrow at its end
- **THEN** the arrow points to the right, into the shape

#### Scenario: Crow's foot

- **WHEN** an editor chooses crow's foot for the end of a line docked at a shape
- **THEN** three short strokes fan out from the line and meet the shape's outline

#### Scenario: Head on a dashed line

- **WHEN** a dashed line has a circle at its end
- **THEN** the circle is drawn whole, not dashed

### Requirement: Line style and width

An editor SHALL be able to make selected lines solid, dashed or dotted, and thin, medium or thick. Medium SHALL be the width lines had before. The choice SHALL apply to all selected lines as one step that can be undone, and SHALL show on the board, in the overview picture and in the exported image.

#### Scenario: Dashed line

- **WHEN** an editor selects a line and chooses dashed
- **THEN** the line is drawn in dashes, also around the corners of an elbow line

#### Scenario: Dotted line

- **WHEN** an editor selects a line and chooses dotted
- **THEN** the line is drawn as a row of round dots

#### Scenario: Thick arrow

- **WHEN** an editor selects an arrow and chooses thick
- **THEN** the line is drawn wider and its head is larger

#### Scenario: Mixed selection

- **WHEN** a solid and a dashed line are selected
- **THEN** none of the three styles is shown as chosen

### Requirement: Curved lines

A curved line SHALL run as a smooth curve between its ends. It SHALL leave and enter a docked end at a right angle to that side. A free or loosely attached end SHALL leave horizontally or vertically, towards the other end. A curved line SHALL be selected by a click anywhere on it and SHALL follow its elements like any line.

#### Scenario: Curve between two shapes

- **WHEN** an arrow is docked at the right side of one shape and the top side of a shape below and to the right of it, and an editor switches it to curved
- **THEN** the arrow leaves the first shape to the right, bends down and enters the second shape from above

#### Scenario: Curve follows

- **WHEN** an element at one end of a curved arrow is moved
- **THEN** the curve is drawn anew between the same docking points

#### Scenario: Selecting a curve

- **WHEN** an editor clicks on the middle of a curved line
- **THEN** the line is selected, and the handles of its ends are shown at its start and its end

### Requirement: Line choices for the next line

The heads with their kinds, the line style, the width and the form chosen last SHALL be kept on the device and SHALL apply to every new line, drawn with the arrow tool, from a docking point or with a connected copy. Before any choice a new line SHALL have no head at the start, an arrow at the end, and be solid, medium and straight. A form chosen before this change SHALL be kept.

#### Scenario: Dotted arrow for the next arrow

- **WHEN** an editor makes a line dotted with a circle at its start and then draws a new arrow
- **THEN** the new arrow is dotted and starts with a circle, also after the board is opened again on that device

#### Scenario: Before any choice

- **WHEN** an editor on a device without a choice draws an arrow
- **THEN** it is solid, medium and straight, with an arrow at its end only

#### Scenario: Form chosen before

- **WHEN** an editor had chosen elbow before this change and draws an arrow afterwards
- **THEN** the arrow is an elbow arrow

### Requirement: Line choices are checked and stored by the server

The server SHALL store the kind of each head and the line style of a line, and SHALL refuse an unknown kind of head or an unknown line style. A line stored without a kind of head or a line style SHALL keep arrows as heads and be solid.

#### Scenario: Styled line survives closing

- **WHEN** a person adds a thick, dashed, curved line with a bar at its start and a crow's foot at its end, closes the board and opens it again
- **THEN** the line is thick, dashed and curved, with the same heads

#### Scenario: Unknown kind of head

- **WHEN** a connection sends a line with a star as the kind of its end
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Unknown line style

- **WHEN** a connection sends a line with the style wavy
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Lines from before keep their look

- **WHEN** a board holds lines that were stored before lines had kinds of heads or a style
- **THEN** they are drawn solid, in their width, with filled arrows where they had heads
