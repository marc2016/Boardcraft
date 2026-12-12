## ADDED Requirements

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

## MODIFIED Requirements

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
