# whiteboard-canvas Specification

## Purpose

Defines what can be put on a board and how it is worked on: sticky notes, shapes, text, pen strokes and attached arrows, selecting, moving, resizing and ordering them, the view, undo and redo, the background and the export as an image.

## Requirements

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

### Requirement: Elements

A user with the role editor or owner SHALL be able to create sticky notes in six colours, the shapes rectangle, ellipse and diamond, text, freehand strokes, lines with or without arrowheads, icons and emoji. Sticky notes and shapes SHALL carry text that wraps inside them.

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

#### Scenario: Placing an icon from the picker
- **WHEN** an editor chooses an icon in the picker of the icon tool and clicks on the board, or drags the icon from the picker onto the board
- **THEN** the icon appears in the colour chosen in the picker where it was clicked or dropped

#### Scenario: Placing an emoji from the picker
- **WHEN** an editor chooses an emoji in the emoji tab of the picker and clicks on the board, or drags it from the picker onto the board
- **THEN** the emoji appears in the skin tone chosen in the picker where it was clicked or dropped

#### Scenario: Editing text

- **WHEN** an editor double-clicks a sticky note, a shape or a text, or presses Enter while it is selected
- **THEN** its text can be edited in place, and the change is kept when the editor clicks elsewhere or presses Escape

### Requirement: Arrows bind to elements

An end of a line that is drawn from or to an element SHALL stay attached to it. An end let go on a docking point SHALL be docked: it stays at the middle of that side while the element is moved or resized. While the line would cross its own element from there, the end SHALL be drawn at the side facing the other end, and SHALL return once the docked side faces it again. An end let go elsewhere on the element SHALL be attached loosely: it meets the outline on the way towards the other end. An end drawn on the empty board SHALL stay free, unless the arrow was drawn from a docking point. When an attached element is deleted, the line SHALL remain and that end SHALL become free where it was.

#### Scenario: Arrow follows

- **WHEN** an arrow connects two elements and one of them is moved
- **THEN** the arrow still connects their outlines

#### Scenario: Docked end stays on its side

- **WHEN** an arrow is docked at the top of a sticky note and the note is moved, staying below the other end of the arrow
- **THEN** the arrow still meets the middle of the note's top side

#### Scenario: Docked end switches instead of crossing

- **WHEN** a straight arrow is docked at the top of a sticky note and the note is moved above the other end of the arrow
- **THEN** the arrow meets the middle of the side of the note that faces the other end and does not cross the note

#### Scenario: Docked end switches back

- **WHEN** that note is moved back below the other end of the arrow
- **THEN** the arrow meets the middle of the note's top side again

#### Scenario: Elbow arrow keeps its side beside the element

- **WHEN** an elbow arrow is docked at the top of a sticky note and the other end lies to the right of the note at the same height
- **THEN** the arrow still leaves the note's top side and turns towards the other end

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

A member SHALL be able to download a board as a PNG image that shows all its elements on its background. Icons SHALL appear in it in their colour, emoji in the drawing of the shipped set, and a picture SHALL not be made before the drawings of all icons and emoji on the board are loaded.

#### Scenario: Export

- **WHEN** a member chooses "Export as image"
- **THEN** a PNG named after the board is downloaded that shows all elements, with text in the app's typeface

#### Scenario: Export with icons
- **WHEN** a member exports a board with a red icon that nobody has looked at in this browser yet
- **THEN** the PNG shows the icon in red, and the same holds for the preview on the overview

#### Scenario: Export with emoji
- **WHEN** a member exports a board with 🚀 and 🇯🇵 in a browser that has not drawn them yet
- **THEN** the PNG shows both in the drawing of the shipped set, the same in every browser, and the same holds for the preview on the overview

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

Every sticky note, shape, text, icon and emoji SHALL have four docking points: the middles of its top, right, bottom and left sides. Their markers SHALL be shown to an editor just outside these places while the pointer is over the element and while the element is the only one selected. They are not shown to viewers, to several selected elements, or while something is being moved or resized.

#### Scenario: Hovering an element

- **WHEN** an editor with the select tool or the arrow tool moves the pointer over a shape
- **THEN** four markers appear just outside the middle of its four sides, and they go away when the pointer leaves the shape and its markers

#### Scenario: Hovering an icon
- **WHEN** an editor with the select tool moves the pointer over an icon
- **THEN** four markers appear just outside the middle of the four sides of its box

#### Scenario: Arrow docked at an icon
- **WHEN** an arrow is docked at the left side of an icon and the icon is made larger
- **THEN** the arrow meets the middle of the new left side of the icon's box

#### Scenario: Arrow docked at an emoji
- **WHEN** an arrow is drawn from the right marker of an emoji to a sticky note
- **THEN** it starts at the middle of the right side of the emoji's box and moves with the emoji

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

When an arrow drawn from a docking point is let go on the empty board, or a marker is clicked without dragging, a new element of the same kind SHALL be placed at the end of the arrow: the same type, shape, icon, emoji, colour, fill, opacity and size as the element the arrow starts from, without text. The arrow SHALL be docked at the copy's opposite side. The copy SHALL be selected, with its text ready for typing where it can carry text, and all of it SHALL be one step.

#### Scenario: Dragging to the empty board

- **WHEN** an editor drags from the right marker of a blue, filled rectangle and lets go on the empty board
- **THEN** a blue, filled rectangle of the same size without text appears with the middle of its left side where the pointer was let go, the arrow is docked there, and the new rectangle's text can be typed at once

#### Scenario: Copy of a shape that can be seen through

- **WHEN** an editor clicks the right marker of a magenta shape at 40 % without dragging
- **THEN** the copy is a magenta shape at 40 %

#### Scenario: Copy of an icon
- **WHEN** an editor clicks the right marker of an orange "server" icon of 64 × 64 without dragging
- **THEN** an orange "server" icon of 64 × 64 appears to its right, connected by an arrow, and is selected without a text editor

#### Scenario: Copy of an emoji
- **WHEN** an editor clicks the bottom marker of a 👍🏾 of 96 × 96 without dragging
- **THEN** a 👍🏾 of 96 × 96 appears below it, connected by an arrow, and is selected without a text editor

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

### Requirement: Icons on a board
An editor SHALL be able to place icons from the Material Design Icons on a board. An icon SHALL be a square element that shows one icon of the set the app ships, in one colour, without text and without background. It SHALL be selected, moved, duplicated, ordered, deleted, undone and shared with everybody on the board like any other element. Wherever the board cannot draw an icon's name, it SHALL show a placeholder of the same size and keep the element as it is.

#### Scenario: Placing an icon
- **WHEN** an editor chooses the icon "lightbulb-outline" in the picker and clicks on the board
- **THEN** a black lightbulb icon of 48 × 48 appears centred at that place, is selected, and everybody who has the board open sees it

#### Scenario: Selecting an icon by its box
- **WHEN** an editor clicks inside the box of an icon, between the lines of its drawing
- **THEN** the icon is selected

#### Scenario: No text on an icon
- **WHEN** an editor double-clicks an icon or presses Enter while it is selected
- **THEN** no text editor opens and the icon stays as it is

#### Scenario: Duplicate and undo
- **WHEN** an editor duplicates a red icon and then activates "Undo"
- **THEN** a red copy of the same icon appears beside it, and "Undo" takes the copy away again

#### Scenario: Unknown icon
- **WHEN** a board holds an icon whose name the app no longer ships
- **THEN** a placeholder is drawn in its box, it can still be moved, recoloured and deleted, and its name is kept

### Requirement: Resizing an icon keeps it square
An icon SHALL keep equal width and height. Resizing it from any handle SHALL change both together; resizing a selection with icons in it SHALL keep each icon square and in its place relative to the selection. No icon SHALL be smaller than the smallest size of any element.

#### Scenario: Dragging a side handle
- **WHEN** an editor drags the right handle of a 48 × 48 icon 48 units to the right
- **THEN** the icon is 96 × 96

#### Scenario: Icon in a larger selection
- **WHEN** an editor resizes a selection of a shape and an icon to twice its width but the same height
- **THEN** the shape becomes twice as wide, and the icon stays square and keeps its place in the selection

### Requirement: Colours of icons
An icon SHALL take one of the 15 colours of shapes. Black, grey, red, orange, green, blue and purple SHALL draw it in the colour of a line of that name. The other colours but white SHALL draw it in the outline colour of a shape of that name, darkened only as far as needed for a contrast of 3:1 against the white board. White SHALL draw it white.

#### Scenario: Colouring an icon
- **WHEN** an editor selects an icon and chooses "Teal" from its palette
- **THEN** the icon is drawn in teal, the same teal as the outline of a teal shape, for everybody who has the board open

#### Scenario: Same colour as a line
- **WHEN** a blue icon and a blue arrow are on the board
- **THEN** both are drawn in the same blue

#### Scenario: Yellow icon on the board
- **WHEN** a yellow icon lies on the white board
- **THEN** it is drawn in a yellow that stands out against the board with a contrast of at least 3:1

#### Scenario: White icon on a dark shape
- **WHEN** a white icon lies on a black filled rectangle
- **THEN** the icon is drawn white and can be seen on the rectangle

#### Scenario: Icons together with other elements
- **WHEN** an editor selects an icon and an arrow and chooses "Green" from the seven colours offered for them
- **THEN** both become green

### Requirement: Icons are checked and stored by the server
Besides what it refuses for every element, the server SHALL refuse an icon whose name is not in the icon set the app ships, or whose colour is not one of the 15 colours of icons. It SHALL store an icon with its height equal to its width, and SHALL keep accepting names of icons that are later marked as deprecated.

#### Scenario: Coloured icon survives closing
- **WHEN** a person places a magenta "rocket-launch" icon, closes the board and opens it again
- **THEN** the icon is a magenta rocket of the same size at the same place

#### Scenario: Unknown icon name
- **WHEN** a connection sends an icon named "no-such-icon"
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Unknown colour of an icon
- **WHEN** a connection sends an icon in a colour that is no colour of icons, such as "turquoise"
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Icon that is not square
- **WHEN** a connection sends an icon 40 wide and 60 high
- **THEN** the server stores it 40 wide and 40 high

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

While an editor drags one or more sticky notes, each dragged note SHALL look lifted: a larger, softer shadow and a slight tilt. When the notes are let go they SHALL settle back to flat with a small spring. Lifting SHALL NOT change where a note ends up, and SHALL look the same with a mouse, a pen or a finger.

#### Scenario: Dragging a note

- **WHEN** an editor drags a sticky note
- **THEN** the note shows a larger shadow and a slight tilt while it follows the pointer

#### Scenario: Letting go

- **WHEN** the editor lets go of the dragged note
- **THEN** the note settles flat at the place where it was let go

#### Scenario: Dragging with a finger

- **WHEN** an editor drags a sticky note with one finger on a touch screen
- **THEN** the note lifts as with a mouse and follows the finger without lagging behind

#### Scenario: Others see no lift

- **WHEN** an editor drags a note
- **THEN** other people on the board see the note glide to its new places without a tilt

### Requirement: Changes not made by the pointer are eased

When undo or redo moves, resizes or recolours an element, the element SHALL move and resize smoothly to its new place and size within about a quarter of a second, and its colour SHALL fade to the new one. Lines attached to it SHALL follow it along the way. Moving and resizing with the person's own pointer or keys SHALL follow without delay. When the page is held up and a frame comes late, the element SHALL move on only a short step of its way, so that the rest of the way still shows.

#### Scenario: Undo of a move

- **WHEN** an editor moves a note and then undoes that
- **THEN** the note glides back to its old place and arrows attached to it follow

#### Scenario: Dragging stays direct

- **WHEN** an editor drags or resizes an element with the pointer
- **THEN** the element follows the pointer without lagging behind

#### Scenario: Changing the colour

- **WHEN** an editor changes the colour of a selected note
- **THEN** the note fades to the new colour

#### Scenario: A slow device

- **WHEN** an editor undoes a move on a device that takes longer to draw the change than the glide lasts
- **THEN** the note still glides back over several frames instead of jumping

### Requirement: Reduced motion on the board

When the operating system or browser asks for reduced motion, elements on the board SHALL appear, disappear, move, resize and change colour at once, and a dragged note SHALL NOT tilt. Elements let go over the bin SHALL fade out briefly where they are instead of falling into it. Where an element ends up SHALL be the same as with motion.

#### Scenario: Reduced motion requested

- **WHEN** a person whose system asks for reduced motion places, drags, deletes or undoes a sticky note
- **THEN** every change shows at once and no note tilts

#### Scenario: Reduced motion and the bin

- **WHEN** a person whose system asks for reduced motion lets go of a note over the bin
- **THEN** the note fades out where it is without moving, and the bin neither slides in nor opens its lid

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

### Requirement: Images on a board
When images are available, an editor SHALL be able to put an image on a board by choosing a file with the "Image" button of the toolbar, by dropping image files onto the board, or by pasting an image from the clipboard. The image SHALL appear at its proportions, no larger than 640 on its longer side, and SHALL be selected. Viewers and instances without images SHALL not be offered this.

#### Scenario: Choosing a file
- **WHEN** an editor activates "Image" in the toolbar and chooses a PNG
- **THEN** the image appears in the middle of the view at its proportions and is selected

#### Scenario: Dropping files
- **WHEN** an editor drops two image files onto the board
- **THEN** both appear where they were dropped, side by side, and are selected

#### Scenario: Large image
- **WHEN** an editor puts a photo of 4000 by 3000 pixels on the board
- **THEN** it appears 640 wide and 480 high

#### Scenario: Refused file
- **WHEN** an editor chooses a file that the server refuses as too large or of an unsupported format
- **THEN** nothing is put on the board and the editor is told why

#### Scenario: Images not available
- **WHEN** image storage is not configured, or the person is a viewer
- **THEN** the toolbar has no "Image" button, and dropping or pasting images does nothing

### Requirement: Working with an image
An image SHALL be selected, moved, duplicated, reordered, deleted and undone like the other elements. Dragging a corner of a single selected image SHALL keep its proportions; dragging a side SHALL stretch it. An image SHALL have no text and no colour. Where its file cannot be shown, a placeholder SHALL stand in its place.

#### Scenario: Resizing at a corner
- **WHEN** an editor drags a corner handle of a selected image
- **THEN** the image grows or shrinks and keeps its proportions

#### Scenario: Duplicating
- **WHEN** an editor duplicates an image
- **THEN** a copy showing the same picture appears beside it

#### Scenario: File missing
- **WHEN** an image element refers to a file that cannot be loaded
- **THEN** the board shows a placeholder of the same size in its place

#### Scenario: Screen reader
- **WHEN** a person moves to an image with the keyboard
- **THEN** it is announced as an image with the name of its file

### Requirement: Pasting images from the clipboard
When images are available, an editor SHALL be able to paste an image from the clipboard onto the board with Ctrl+V or ⌘V, or with "Paste" from the browser's menu. Image data, such as a screenshot, and copied image files SHALL both be accepted. The image SHALL be placed as one chosen with the "Image" button: in the middle of the view, at its proportions, selected. While a text is being edited, pasting SHALL go into the text as before.

#### Scenario: Screenshot
- **WHEN** an editor takes a screenshot to the clipboard and presses Ctrl+V or ⌘V on the board
- **THEN** the screenshot appears in the middle of the view at its proportions and is selected

#### Scenario: Copied image file
- **WHEN** an editor copies a JPEG file in the file manager and pastes it on the board
- **THEN** the picture appears in the middle of the view and is selected

#### Scenario: Image copied in the browser
- **WHEN** an editor uses "Copy image" on a picture in another tab and pastes it on the board
- **THEN** the picture appears in the middle of the view and is selected

#### Scenario: Several images
- **WHEN** an editor pastes two copied image files at once
- **THEN** both appear side by side in the middle of the view and are selected

#### Scenario: While typing text
- **WHEN** an editor is typing the text of a sticky note and pastes
- **THEN** the pasted text goes into the note, and no image is placed

#### Scenario: Clipboard without an image
- **WHEN** an editor pastes while the clipboard holds no image
- **THEN** nothing is put on the board

#### Scenario: Viewer
- **WHEN** a viewer pastes an image on the board
- **THEN** nothing is put on the board

### Requirement: Docking points on images
Every image SHALL have the four docking points of the other elements, at the middles of its top, right, bottom and left sides, shown and used as on a shape: arrows SHALL be drawn from them with the select and the arrow tool, end on them docked, and stay docked while the image is moved or resized. Lines let go elsewhere on an image SHALL attach loosely to its outline.

#### Scenario: Markers on an image
- **WHEN** an editor with the select tool moves the pointer over an image
- **THEN** four markers appear just outside the middle of its four sides

#### Scenario: Arrow from an image
- **WHEN** an editor drags from the right marker of an image onto the left marker of a sticky note
- **THEN** an arrow connects the middle of the image's right side with the middle of the note's left side

#### Scenario: Arrow to an image
- **WHEN** an editor drags from the bottom marker of a shape onto the top marker of an image and then moves and resizes the image
- **THEN** the arrow stays docked at the middle of the image's top side

#### Scenario: Loosely attached
- **WHEN** an editor draws an arrow and lets its end go in the middle of an image
- **THEN** the end meets the image's outline on the way towards the other end, and follows the image when it is moved

#### Scenario: Image deleted
- **WHEN** an image that an arrow is docked to is deleted
- **THEN** the arrow remains and that end becomes free where it was

### Requirement: Connected element from an image
When an arrow drawn from a docking point of an image is let go on the empty board, or a marker of an image is clicked without dragging, a sticky note of the standard size in the colour chosen last SHALL be placed at the end of the arrow instead of a copy of the image, placed and connected as a connected copy is, with its text ready for typing, as one step.

#### Scenario: Click on a marker of an image
- **WHEN** an editor clicks the right marker of an image without dragging
- **THEN** a sticky note appears to the right of the image at a fixed distance, an arrow connects the middle of the image's right side with the middle of the note's left side, and the note's text can be typed at once

#### Scenario: Dragging to the empty board
- **WHEN** an editor drags from the bottom marker of an image and lets go on the empty board
- **THEN** a sticky note appears with the middle of its top side where the pointer was let go, and the arrow is docked there

### Requirement: Hovered docking point stands out
On every element that has docking points, the marker under the pointer SHALL stand out from the other markers before anything is pressed: it SHALL grow and be filled with the accent colour, so that the editor sees which point a drag or a click will use. It SHALL return to normal when the pointer leaves it. With reduced motion, the change SHALL happen without animation.

#### Scenario: Pointer over a marker
- **WHEN** an editor moves the pointer over the right marker of a shape
- **THEN** that marker grows and is filled with the accent colour, and the other three markers stay as they are

#### Scenario: Pointer leaves the marker
- **WHEN** the pointer moves from the marker back onto the shape
- **THEN** the marker returns to its normal size and look, and all four markers stay shown

#### Scenario: Every kind of element
- **WHEN** an editor moves the pointer over a marker of a sticky note, a text or an image
- **THEN** that marker stands out in the same way

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion and an editor moves the pointer over a marker
- **THEN** the marker stands out at once, without growing gradually

#### Scenario: Touch screen
- **WHEN** an editor uses a touch screen, where there is no pointer to hover
- **THEN** the markers look as before

### Requirement: Image elements are checked by the server
The server SHALL accept an image element only with a position, a width and a height within the limits of other elements, a file name of at most 255 characters, and a reference to an image that was uploaded for the same board. Otherwise it SHALL refuse the element as invalid and store nothing.

#### Scenario: Image survives closing
- **WHEN** a person puts an image on a board, closes the board and opens it again
- **THEN** the image is there at the same place and size

#### Scenario: Image of another board
- **WHEN** a connection sends an image element that refers to an image uploaded for another board
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Unknown image
- **WHEN** a connection sends an image element that refers to no uploaded image
- **THEN** the server answers with a refusal and stores nothing

### Requirement: Exported pictures show images
The PNG export and the preview tile of a board SHALL show its images. An image whose file cannot be loaded SHALL appear as its placeholder.

#### Scenario: Export with an image
- **WHEN** a member exports a board that holds an image
- **THEN** the downloaded PNG shows the picture at its place and size

#### Scenario: Preview with an image
- **WHEN** an editor puts an image on a board and returns to the overview
- **THEN** the tile of the board shows the picture

### Requirement: Deleting by dragging into the bin

While an editor drags one or more elements on the board, a bin SHALL be shown. While the pointer is over the bin it SHALL open and be highlighted. Letting go over the bin SHALL delete the dragged elements in the same way as the Delete key: lines attached to them stay with free ends, and "Deleted" is announced. Letting go anywhere else SHALL move the elements as before. When the drag ends, the bin SHALL go away.

#### Scenario: The bin appears while dragging

- **WHEN** an editor starts dragging a sticky note
- **THEN** the bin is shown, and it is not shown before the drag begins or after it ends

#### Scenario: Over the bin

- **WHEN** the editor drags the note until the pointer is over the bin
- **THEN** the bin opens and is highlighted, and it closes again when the pointer leaves it

#### Scenario: Letting go over the bin

- **WHEN** the editor lets go of a dragged selection of a note and a shape over the bin
- **THEN** both are deleted, "Deleted 2 elements" is announced, and an arrow attached to the shape stays with a free end

#### Scenario: Letting go elsewhere

- **WHEN** the editor drags a note close to the bin but lets go beside it
- **THEN** the note stays on the board at the place where it was let go

#### Scenario: With a finger

- **WHEN** an editor on a phone drags a note into the bin with a finger and lifts it there
- **THEN** the note is deleted

#### Scenario: Viewers

- **WHEN** a viewer presses and drags on an element
- **THEN** no bin is shown

### Requirement: Undo of a deletion in the bin

Moving elements into the bin and deleting them SHALL be one step of the history. Undoing it SHALL bring the elements back at the place they had before the drag began; redo SHALL delete them again.

#### Scenario: Undo after the bin

- **WHEN** an editor drags a note into the bin and then undoes
- **THEN** the note is back at the place where it was before it was dragged, and the arrows attached to it before are attached again

#### Scenario: Redo after the bin

- **WHEN** the editor then redoes
- **THEN** the note is deleted again

### Requirement: Elements fall into the bin with motion

Elements let go over the bin SHALL leave towards the bin within about half a second: a sticky note crumples and falls into it, every other element shrinks into it. Other people on the board SHALL see the elements leave as with any deletion. The motion SHALL follow the rules for elements in view and for many elements at once, and SHALL NOT delay the deletion.

#### Scenario: A note into the bin

- **WHEN** an editor lets go of a sticky note over the bin
- **THEN** the note crumples and falls into the bin, and it can no longer be selected while it does

#### Scenario: A shape into the bin

- **WHEN** an editor lets go of a shape over the bin
- **THEN** the shape shrinks into the bin

#### Scenario: Others on the board

- **WHEN** an editor drags a note into the bin while another person has the board open
- **THEN** the other person sees the note shrink away at its place and sees no bin

### Requirement: Strokes drawn on a sticky note belong to it
A pen stroke, highlighter strokes included, SHALL belong to a sticky note when the topmost element at the point where the stroke starts is that note or ink on it, and more than half of the stroke's points lie inside the note. Every other stroke SHALL stay free on the board. Strokes drawn before this change SHALL stay free.

#### Scenario: Writing on a note
- **WHEN** an editor writes a word with the pen inside a sticky note
- **THEN** the stroke belongs to the note

#### Scenario: Stroke that runs off the note
- **WHEN** an editor starts a stroke on a sticky note and draws most of it out onto the board
- **THEN** the stroke stays free on the board

#### Scenario: Stroke that starts beside the note
- **WHEN** an editor starts a stroke on the board next to a sticky note and draws it into the note
- **THEN** the stroke stays free on the board

#### Scenario: Another element above the note
- **WHEN** a shape lies over part of a sticky note and an editor starts a stroke on the shape there
- **THEN** the stroke stays free on the board

#### Scenario: Strokes from before
- **WHEN** a board holds strokes on sticky notes that were drawn before this change
- **THEN** they stay free and do not move when the notes are moved

### Requirement: A note's ink moves with it
Every change of a sticky note's place SHALL move its ink by the same distance in the same step: dragging, the arrow keys, aligning and distributing. When the note is moved as part of a selection, its ink SHALL be moved once, also when strokes of it are selected as well.

#### Scenario: Dragging the note
- **WHEN** an editor drags a sticky note with handwriting on it to another place
- **THEN** the handwriting moves with the note and stays at the same place on it

#### Scenario: Arrow keys
- **WHEN** an editor selects a sticky note with ink on it and presses an arrow key
- **THEN** the note and its ink move by the same distance

#### Scenario: Aligning
- **WHEN** an editor aligns three sticky notes with ink on them at their left edges
- **THEN** each note's ink keeps its place on its note

### Requirement: Duplicating and deleting a note include its ink
Duplicating a sticky note SHALL duplicate its ink onto the copy, where the copies belong to the copy. Deleting a sticky note SHALL delete its ink.

#### Scenario: Duplicating
- **WHEN** an editor duplicates a sticky note with handwriting on it
- **THEN** the copy shows the same handwriting at the same place on it, and moving the copy moves that handwriting while the original's stays

#### Scenario: Deleting
- **WHEN** an editor deletes a sticky note with handwriting on it
- **THEN** the handwriting is gone from the board as well

### Requirement: Undo treats a note and its ink as one step
Moving, duplicating or deleting a sticky note together with its ink SHALL be one entry in the history of the person who did it, undone and redone at once.

#### Scenario: Undoing a deletion
- **WHEN** an editor deletes a sticky note with handwriting on it and then undoes once
- **THEN** the note and its handwriting are back, and the handwriting still moves with the note

#### Scenario: Undoing a move
- **WHEN** an editor drags a sticky note with ink on it and then undoes once
- **THEN** the note and its ink are back at their earlier place together

### Requirement: Resizing a note does not change its ink
Resizing a sticky note, at any handle, SHALL leave its ink where it is on the board and at its size, so that a bigger note gives more room to draw. When a note is resized as part of a selection of several elements, its ink SHALL keep its place relative to the middle of the note, at its size.

#### Scenario: Making the note bigger
- **WHEN** an editor drags the right edge of a sticky note with handwriting outwards
- **THEN** the handwriting stays where it was and at its size, and there is more empty room on the note to the right

#### Scenario: Resizing several elements
- **WHEN** an editor resizes a selection of a sticky note with ink on it and a shape
- **THEN** the ink stays at the same place relative to the middle of the note and keeps its size

### Requirement: A click on a note's ink selects the note
A click or a drag on a note's ink SHALL act on the note as a click or a drag on the note does. A click on the ink of a note that is selected alone SHALL select the stroke under the pointer. Hidden ink outside the note SHALL not be hit.

#### Scenario: Grabbing a note by its handwriting
- **WHEN** an editor presses on the handwriting of a sticky note and drags
- **THEN** the note moves with its handwriting

#### Scenario: Selecting one stroke
- **WHEN** an editor clicks a sticky note with ink on it and then clicks one of its strokes
- **THEN** that stroke alone is selected and can be recoloured or deleted

#### Scenario: Hidden ink
- **WHEN** an editor clicks the board where hidden ink of a narrowed sticky note lies
- **THEN** neither the note nor the stroke is selected

### Requirement: A stroke moved on its own finds its note again
When a stroke that is moved without its note, or a free stroke, ends up so that more than half of its points lie inside a sticky note, it SHALL belong to the topmost such note; otherwise it SHALL be free on the board.

#### Scenario: Moving a stroke off the note
- **WHEN** an editor selects one stroke of a sticky note's ink and drags it out onto the board
- **THEN** the stroke is free on the board and no longer moves with the note

#### Scenario: Moving a stroke onto a note
- **WHEN** an editor drags a free stroke so that it lies inside a sticky note
- **THEN** the stroke belongs to that note and moves with it from then on

### Requirement: Ink on notes is shared and kept
Everybody who has the board open SHALL see a stroke belong to its note, and the note's ink move, be duplicated and be deleted with it, as soon as the editor's changes arrive. A stroke whose note no longer exists SHALL be shown as a free stroke where it is.

#### Scenario: Seen by another person
- **WHEN** an editor writes on a sticky note and drags the note away while another person has the board open
- **THEN** the other person sees the handwriting move with the note

#### Scenario: Survives reopening
- **WHEN** an editor writes on a sticky note, closes the board and opens it again
- **THEN** the handwriting still moves with the note

#### Scenario: Note deleted while drawing
- **WHEN** an editor draws on a sticky note while another person deletes that note
- **THEN** the finished stroke stays on the board as a free stroke for everybody

#### Scenario: Duplicated board
- **WHEN** a member duplicates a board, or makes a board from a template, that holds a sticky note with handwriting
- **THEN** the handwriting in the new board moves with its note

### Requirement: The server checks the note of a stroke
The server SHALL keep the note a stroke belongs to and SHALL refuse a stroke whose note is not an element id. A stroke without a note SHALL be stored as a free stroke.

#### Scenario: Stroke with a note
- **WHEN** a connection sends a pen stroke that names the id of a note
- **THEN** the server stores the stroke with that note

#### Scenario: Invalid note
- **WHEN** a connection sends a pen stroke whose note is not an id
- **THEN** the server answers with a refusal, stores nothing and the other elements stay untouched

#### Scenario: Stroke without a note
- **WHEN** a connection sends a pen stroke without a note
- **THEN** the server stores it as a free stroke

### Requirement: Exported pictures show ink on notes clipped
The PNG export and the preview tile of a board SHALL draw a note's ink as the board does: right above the note and hidden outside it.

#### Scenario: Export with clipped ink
- **WHEN** a member exports a board with a sticky note whose handwriting runs over its edge
- **THEN** the PNG shows the handwriting on the note, cut off at the note's edge

### Requirement: Emoji on a board
An editor SHALL be able to place emoji on a board. An emoji SHALL be a square element that shows one emoji of the set the app ships, skin tones and flags included, without colour, text or background. It SHALL be selected, moved, duplicated, ordered, deleted, undone and shared with everybody on the board like any other element, and look the same on every device.

#### Scenario: Placing an emoji
- **WHEN** an editor chooses 🎉 in the emoji tab of the picker and clicks on the board
- **THEN** a 🎉 of 64 × 64 appears centred at that place, is selected, and everybody who has the board open sees it

#### Scenario: Same look on every device
- **WHEN** one person places 🇩🇪 on Windows and another person looks at the board on macOS
- **THEN** both see the same drawing of the German flag, not two letters

#### Scenario: Selecting an emoji by its box
- **WHEN** an editor clicks inside the box of an emoji where its drawing leaves a gap
- **THEN** the emoji is selected

#### Scenario: No text and no colour on an emoji
- **WHEN** an editor selects an emoji and double-clicks it or presses Enter
- **THEN** no text editor opens, and the bar at the selection offers no "Colour"

#### Scenario: Emoji together with other elements
- **WHEN** an editor selects an emoji and a shape and chooses "Red"
- **THEN** the shape becomes red and the emoji stays as it is

#### Scenario: Unknown emoji
- **WHEN** a board holds an emoji the app can no longer draw
- **THEN** a placeholder is drawn in its box, it can still be moved and deleted, and its emoji is kept

### Requirement: Resizing an emoji keeps it square
An emoji SHALL keep equal width and height, resized from any handle or as part of a larger selection exactly as an icon is, and no emoji SHALL be smaller than the smallest size of any element.

#### Scenario: Dragging a corner handle
- **WHEN** an editor drags the bottom-right handle of a 64 × 64 emoji 64 units to the right and 10 down
- **THEN** the emoji is 128 × 128

#### Scenario: Emoji in a larger selection
- **WHEN** an editor resizes a selection of a note and an emoji to twice its width but the same height
- **THEN** the emoji stays square and keeps its place in the selection

### Requirement: Emoji are checked and stored by the server
Besides what it refuses for every element, the server SHALL refuse an emoji that is not one of the emoji the app ships. It SHALL store an emoji with its height equal to its width, and SHALL keep accepting an emoji once it has been shipped, even when a later version of the set drops it.

#### Scenario: Emoji survives closing
- **WHEN** a person places 👍🏽, closes the board and opens it again
- **THEN** it is 👍🏽 with the same skin tone, size and place

#### Scenario: Not an emoji
- **WHEN** a connection sends an emoji element whose value is "ab", two emoji, or an emoji the app does not ship
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Emoji that is not square
- **WHEN** a connection sends an emoji 50 wide and 80 high
- **THEN** the server stores it 50 wide and 50 high

### Requirement: Size of new sticky notes
A new sticky note placed with the tool, dragged out of its flyout, or made as the connected note of an image, a timer or a to-do list SHALL have the size the person last gave a single sticky note by resizing it on that device, and otherwise the size set for the instance. The device SHALL remember the last size for every board and across reloads. Duplicates and connected copies of a note SHALL keep the size of the note they copy.

#### Scenario: Default size
- **WHEN** an editor who never resized a note on the device places a sticky note
- **THEN** it has the size set for the instance

#### Scenario: Size remembered
- **WHEN** an editor resizes a sticky note to 192 × 120 and then places a sticky note on another board
- **THEN** the new note is 192 × 120

#### Scenario: Existing notes unchanged
- **WHEN** a board holding 168 × 168 notes is opened after the default became smaller
- **THEN** those notes keep their size

### Requirement: Sticky notes have a folded corner

Every sticky note SHALL show its bottom-right corner folded over onto the note: the corner is cut away, and the folded part shows a slightly darker shade of the note's colour with a small shadow under it. The fold SHALL grow with the note's shorter side within fixed bounds. Dark text SHALL stay readable on the folded part. The fold SHALL NOT change what a note holds, where it can be selected, or its text.

#### Scenario: A new note

- **WHEN** an editor places a yellow sticky note
- **THEN** the note shows its bottom-right corner folded, with a darker yellow on the fold and the board visible where the corner is cut away

#### Scenario: Every colour

- **WHEN** an editor changes a note's colour
- **THEN** the folded corner takes the darker shade of the new colour

#### Scenario: Small and large notes

- **WHEN** an editor makes a note much smaller or much larger
- **THEN** the fold shrinks or grows with it but never covers more than a small corner of the note

#### Scenario: Selecting by the corner

- **WHEN** a person clicks or taps the place where the corner is cut away
- **THEN** the note is selected as when the note itself is clicked

#### Scenario: Others see the fold

- **WHEN** a person opens a board that holds sticky notes
- **THEN** every note shows the folded corner, without any change to what is stored

### Requirement: Exported pictures show the folded corner

Exported pictures and board previews SHALL show the folded corner of each sticky note, flat, in the same colours as on the board.

#### Scenario: Export with notes

- **WHEN** a member exports a board with a pink and a blue sticky note
- **THEN** the PNG shows both notes with their bottom-right corner folded in a darker pink and a darker blue

### Requirement: The folded corner keeps up with a moving note

While a sticky note is dragged, its folded corner SHALL stay in the note's bottom-right corner on every frame, in every supported browser including Safari. The change between the flat and the lifted corner SHALL only fade, without moving or blurring the corner, and no shadow SHALL show along the cut edge.

#### Scenario: Dragging in Safari

- **WHEN** an editor drags a sticky note across the board in Safari
- **THEN** the lifted corner stays in the note's corner the whole time, without lagging, jumping or flickering

#### Scenario: Flat corner

- **WHEN** a person looks at a sticky note on the board
- **THEN** the folded corner has a soft shadow on the paper and no grey line along the cut

### Requirement: No text selection on the board

Moving, resizing, drawing or clicking on the board SHALL never select text as the browser does, in any supported browser, neither the text of elements nor the text of the layers drawn above the board. A press on the board SHALL remove a text selection that was there before. The fields where the text of an element is typed SHALL still let their text be selected.

#### Scenario: Resizing an element

- **WHEN** an editor drags a handle of a selected element over text on the board and back
- **THEN** no text is shown as selected at any moment of the drag

#### Scenario: A selection from before

- **WHEN** text is selected somewhere on the page and an editor presses on the board
- **THEN** that selection is removed

#### Scenario: Editing text

- **WHEN** an editor edits the text of an element and selects part of it
- **THEN** that part is selected as in any text field

### Requirement: Labels on lines

A line or arrow SHALL be able to carry a label of up to 200 characters, which may span several lines of text. The label SHALL sit centred at the halfway point along the line's path, for straight, elbow and curved lines, on a small background in the colour of the board that hides the line behind it. Its text SHALL have the line's colour. A line without a label SHALL look as before.

#### Scenario: Label on a straight arrow

- **WHEN** a straight arrow runs from a shape on the left to a shape on the right and has the label "yes"
- **THEN** "yes" is shown halfway between the two shapes, centred on the arrow, and the arrow does not run through the text

#### Scenario: Label on an elbow line

- **WHEN** an elbow line with a label turns a corner
- **THEN** the label sits at the point halfway along the whole path, not at the middle of the box around it

#### Scenario: Label in the line's colour

- **WHEN** a red arrow has a label
- **THEN** the label's text is red

### Requirement: A label follows its line

The label SHALL move with the middle of its line whenever the line's path changes: when an end is dragged, when an element at an end is moved or resized, or when the form of the line changes. Everybody on the board SHALL see it follow.

#### Scenario: Moving a docked shape

- **WHEN** an editor moves a shape at the end of a labelled arrow
- **THEN** the label moves along so that it stays at the middle of the arrow, while the shape moves and after

#### Scenario: Switching to curved

- **WHEN** an editor switches a labelled straight line to curved
- **THEN** the label sits at the middle of the curve

### Requirement: Editing the label of a line

An editor SHALL start editing the label of a line by a double click on the line or its label, by Enter while the line is the one selected element, or with "Edit label" in the menu of the selection or in the bar at a selected line. The label SHALL be typed in place. Enter, Escape or a click outside SHALL end editing; Shift+Enter SHALL begin a new line of text. Editing SHALL be one step that can be undone. Viewers and locked lines SHALL not offer it.

#### Scenario: Adding a label

- **WHEN** an editor double-clicks an arrow without a label, types "calls" and presses Enter
- **THEN** the arrow shows "calls" at its middle, and the others on the board see it

#### Scenario: Changing a label

- **WHEN** an editor double-clicks the label "yes" of an arrow
- **THEN** a field with "yes" opens at the label, and what is typed replaces it as it is typed

#### Scenario: Removing a label

- **WHEN** an editor clears the text of a label and ends editing
- **THEN** the line has no label any more and no background is left on it

#### Scenario: Undo

- **WHEN** an editor types a label on a line and then chooses "Undo"
- **THEN** the line is back as it was before editing

#### Scenario: Locked line

- **WHEN** an editor double-clicks a locked line
- **THEN** no field opens and the label stays as it is

### Requirement: The label belongs to its line

A click on a label SHALL select its line. A duplicate of a line SHALL keep its label. The label SHALL be shown in the overview picture and in the exported image, and SHALL be part of what a screen reader says about the line. The label SHALL not be remembered as a choice for the next line.

#### Scenario: Clicking the label

- **WHEN** an editor clicks the label of an arrow
- **THEN** the arrow is selected

#### Scenario: Read out

- **WHEN** a screen reader user selects an arrow labelled "yes" from "Start" to "Done"
- **THEN** the arrow is described with "yes" as well as the elements at its ends

#### Scenario: Next arrow

- **WHEN** an editor labels an arrow and then draws a new arrow
- **THEN** the new arrow has no label

### Requirement: Labels are checked and stored by the server

The server SHALL store the label of a line and SHALL refuse a label longer than 200 characters or one that is not text. A line stored without a label SHALL have none.

#### Scenario: Label survives closing

- **WHEN** a person labels an arrow, closes the board and opens it again
- **THEN** the arrow shows the same label

#### Scenario: Label too long

- **WHEN** a connection sends a line with a label of 201 characters
- **THEN** the server answers with a refusal and stores nothing

### Requirement: Pressures of a stroke
The server SHALL accept a stroke with a pressure for each of its points, each a number from 0 to 1, keep it and send it to everybody. It SHALL refuse a stroke whose pressures are not one number from 0 to 1 per point. A stroke without pressures SHALL stay valid.

#### Scenario: Stroke with pressures
- **WHEN** a client sends a stroke with three points and three pressures from 0 to 1
- **THEN** the server keeps the stroke with its pressures

#### Scenario: Wrong number of pressures
- **WHEN** a client sends a stroke with three points and two pressures
- **THEN** the server refuses the stroke and other elements are not disturbed

### Requirement: Connecting selected elements with arrows
When two or more selected elements are elements arrows dock to, the context menu of the selection SHALL offer "Connect with arrows". It SHALL draw an arrow from each of these elements to the next one in the order in which they were selected, each end docked at the side that faces the other element, in the line choices for the next line, as one step, and SHALL select the new arrows.

#### Scenario: Two notes with the keyboard
- **WHEN** an editor selects a note on the left and then a note on the right with Tab and Space, opens the menu with Shift+F10 and chooses "Connect with arrows"
- **THEN** an arrow runs from the right side of the left note to the left side of the right note, docked at both, and one undo removes it

#### Scenario: A chain
- **WHEN** an editor selects three shapes one after the other and chooses "Connect with arrows"
- **THEN** two arrows connect the first to the second and the second to the third

#### Scenario: Nothing to connect
- **WHEN** the selection holds fewer than two elements that arrows dock to
- **THEN** the menu does not offer "Connect with arrows"

### Requirement: Connected copy with the keyboard
With exactly one unlocked element selected that arrows dock to, Alt+Shift together with an arrow key SHALL do what a click on the docking marker of that side does. Viewers SHALL get nothing for these keys.

#### Scenario: Copy to the right
- **WHEN** an editor selects a yellow note and presses Alt+Shift+Right
- **THEN** an empty yellow note appears to its right, connected by an arrow, selected and ready for typing

### Requirement: Copy, cut and paste
While the board has the focus and no text is being edited, Ctrl+C (⌘C on Apple) SHALL put the selected elements, with the ink on selected notes and the branches of selected topics, on the clipboard, together with their texts as plain text. Ctrl+X (⌘X) SHALL do the same and then delete them as Delete does. Ctrl+V (⌘V) SHALL paste copied elements as new, unlocked elements, centred where the pointer is when it is in view and else in the middle of the window, as one step, and select them.

#### Scenario: Copy and paste on the same board
- **WHEN** an editor selects two notes, presses Ctrl+C, points elsewhere and presses Ctrl+V
- **THEN** two new notes with the same texts lie centred at the pointer and are selected, and the originals are unchanged

#### Scenario: Cut
- **WHEN** an editor selects a note and presses Ctrl+X
- **THEN** the note is gone, and Ctrl+V brings it back as a new note

#### Scenario: Text for other apps
- **WHEN** an editor copies two notes "One" and "Two" and pastes into a text editor
- **THEN** the text editor gets "One" and "Two" on two lines

### Requirement: Pasting on another board
Elements copied on one board SHALL be pasted on another board in the same way, also from another tab. Arrows between copied elements SHALL stay docked to the copies; arrows docked to elements that were not copied SHALL keep their place and come loose. Topics whose parent was not copied SHALL start a mind map of their own.

#### Scenario: Notes and their arrow
- **WHEN** an editor copies two notes and the arrow between them on one board and pastes them on another
- **THEN** the other board shows two notes with the arrow docked to both

#### Scenario: An arrow to something left behind
- **WHEN** the copied arrow was docked to a note that was not copied
- **THEN** the pasted arrow ends where it ended before, without being docked there

### Requirement: Sticky notes look like the cards of the board
A sticky note SHALL be drawn as paper in its colour with all four corners rounded, as the cards of the board are, at most 10 board units and less on small notes, with the soft shadow of the cards. A note SHALL have no folded corner. Pictures and PDFs of a board SHALL show notes the same way.

#### Scenario: Look of a note
- **WHEN** a board holds a pink sticky note
- **THEN** the note shows as pink paper with four rounded corners and a soft shadow, and no folded corner

### Requirement: Ink on a note is drawn above it and clipped to its paper
A note's ink SHALL be drawn right above the note and below every element that lies in front of the note. Ink outside the note's paper, including beyond its rounded corners, SHALL be hidden at the paper's edge but stay in the stroke, and SHALL show again when the note grows over it.

#### Scenario: Element in front of the note
- **WHEN** a shape lies in front of a sticky note with ink on it
- **THEN** the shape covers the note's ink as well as the note

#### Scenario: Bringing the note to the front
- **WHEN** an editor brings a sticky note with ink on it to the front
- **THEN** its ink lies above every other element too, right above the note

#### Scenario: Shrinking and growing back
- **WHEN** an editor makes a sticky note with handwriting narrower than the handwriting, then wide again
- **THEN** the handwriting is cut off at the note's edge while it is narrow, and complete again once the note is wide

#### Scenario: Ink drawn over the edge
- **WHEN** an editor writes on a sticky note and the last letters run a little over its edge
- **THEN** the stroke belongs to the note and the part over the edge is hidden

#### Scenario: Ink across a corner
- **WHEN** an editor writes across the bottom-right corner of a sticky note
- **THEN** the ink shows on the paper and is hidden beyond the rounded corner

### Requirement: Text fits on sticky notes

The text of a sticky note SHALL be set in the usual size while it fits. Text that does
not fit SHALL be set smaller, a pixel at a time, down to 10 px; only past that SHALL typing
make the note taller. A note made elsewhere too small for its text SHALL show it smaller
still, inside the note. The size SHALL follow from the note alone, the same for everyone.

#### Scenario: Short text

- **WHEN** a sticky note holds a few words
- **THEN** they are set in the usual size

#### Scenario: Note filling up

- **WHEN** an editor types on a sticky note until the text no longer fits at the usual size
- **THEN** the text gets smaller and the note keeps its size

#### Scenario: Too much text

- **WHEN** the text of a sticky note does not fit even at the smallest size
- **THEN** it stays at the smallest size and the note grows taller until it fits

#### Scenario: Making a full note larger

- **WHEN** an editor makes a sticky note with shrunk text larger
- **THEN** its text grows back towards the usual size

#### Scenario: Note made elsewhere too small for its text

- **WHEN** the assistant, an import or another tool puts a sticky note on the board whose text does not fit even at the smallest size
- **THEN** the text is drawn smaller still so that it stays inside the note, and grows back when the note is made larger

### Requirement: Size of the emoji and icon picker

The picker of the tool "Emoji and icons" SHALL be large enough to browse without much
scrolling: on a desktop it SHALL show at least nine cells per row and a list of up to
26 rem in height, as far as the screen allows. The number of cells per row SHALL follow the width the picker has,
so that on a narrow screen the grid fits in the window, and the arrow keys SHALL move
by the row length shown.

#### Scenario: Desktop

- **WHEN** an editor opens the tool "Emoji and icons" on a desktop screen
- **THEN** the picker shows nine cells per row

#### Scenario: Phone

- **WHEN** an editor opens the tool on a phone
- **THEN** the picker fits within the screen width and shows as many whole cells per row as fit

#### Scenario: Moving down with the arrow key

- **WHEN** the picker shows nine cells per row and the editor presses the down arrow in the search
- **THEN** the option nine places further on becomes the active one

### Requirement: Filled pen strokes
A pen stroke SHALL be able to carry a fill in one of the shape colours with an opacity of 20, 40, 60, 80 or 100 percent. The app SHALL fill the area the stroke encloses below its line, a click inside the area SHALL select the stroke, and the fill SHALL stay through moving, copying, grouping and exporting. The pieces the eraser leaves of a filled stroke SHALL have no fill.

#### Scenario: A filled stroke is shown and selected
- **WHEN** a board holds a closed pen stroke with a yellow fill and an editor clicks in the middle of its area
- **THEN** the area is yellow and the stroke is selected

#### Scenario: The eraser crosses a filled stroke
- **WHEN** an editor rubs out a piece of the line of a filled stroke
- **THEN** the remaining pieces are lines without a fill, and undo brings the filled stroke back
