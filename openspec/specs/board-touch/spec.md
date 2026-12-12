# board-touch Specification

## Purpose

Defines how a board is used with fingers on tablets and phones, so that every board action that a mouse and keyboard offer can also be done by touch alone.

## Requirements

### Requirement: Moving and zooming the view with two fingers
On a touch screen, two fingers SHALL move and zoom the view in every tool and anywhere on the board, also when they start on an element. A second finger SHALL end whatever the first finger began, without leaving a change behind.

#### Scenario: Pinch over an element
- **WHEN** a user puts two fingers on a sticky note and spreads them
- **THEN** the view zooms around the point between the fingers and the note is neither moved nor changed

#### Scenario: Second finger while drawing
- **WHEN** an editor draws with the pen and puts a second finger on the board
- **THEN** the started stroke is dropped and the two fingers move the view

### Requirement: Double tap edits text
A double tap on a sticky note, a shape or a text with the select tool SHALL start editing its text, as a double click does. A double tap on a line or its label SHALL start editing the line's label. Two taps count as a double tap when they hit the same element within 300 ms and lie no more than 24 px apart.

#### Scenario: Double tap on a note
- **WHEN** an editor taps a sticky note twice quickly
- **THEN** the note is selected and its text is being edited with the caret at its end

#### Scenario: Two slow taps
- **WHEN** an editor taps a note, waits a second and taps it again
- **THEN** the note stays selected and its text is not being edited

#### Scenario: Double tap on an arrow
- **WHEN** an editor taps an arrow twice quickly
- **THEN** the arrow is selected, its label is being edited and the on-screen keyboard opens

### Requirement: Selecting several elements without a keyboard
On a touch screen an editor SHALL be able to select several elements without Shift: a "Select several" switch lets each tap add an element to the selection or take it out. One finger dragged over the empty board SHALL draw a selection frame.

#### Scenario: Adding with taps
- **WHEN** an editor turns on "Select several" and taps two further notes
- **THEN** all three notes are selected and the bar at the selection applies to all of them

#### Scenario: Taking one out
- **WHEN** "Select several" is on and the editor taps a selected note
- **THEN** that note is no longer selected and the others stay selected

#### Scenario: Switch ends with the selection
- **WHEN** "Select several" is on and the editor taps the empty board
- **THEN** the selection is cleared and the switch is off again

### Requirement: Menu of the empty board on a touch screen
A long press on the empty board with the select tool SHALL open a menu at the finger with "Select all" and "Select several". It takes the place of Ctrl+A and of Shift for people without a keyboard.

#### Scenario: Select all by finger
- **WHEN** an editor holds a finger still on the empty board for half a second and chooses "Select all"
- **THEN** every element of the board is selected and no frame is drawn

#### Scenario: Viewer
- **WHEN** a viewer holds a finger on the empty board
- **THEN** no menu opens

### Requirement: Touch targets of at least 44 px
On a device whose main pointer is coarse, every control on the islands, the toolbar, the flyouts, the bar at the selection and the menus SHALL take at least 44 × 44 px. Handles, line ends and docking markers SHALL react within 22 px of their centre.

#### Scenario: Toolbar on a phone
- **WHEN** a board is opened on a phone
- **THEN** each tool button of the toolbar measures at least 44 × 44 px

#### Scenario: Handle by finger
- **WHEN** an editor puts a finger 18 px away from the corner handle of a selected shape and drags
- **THEN** the shape is resized and not moved

### Requirement: Nothing depends on hover
No board action SHALL be reachable only by hovering. A control whose name a mouse shows on hover SHALL also say what it does through its icon, its label or its state, and the docking markers SHALL show on the selected element on a touch screen.

#### Scenario: Markers without hover
- **WHEN** an editor taps a shape on a touch screen
- **THEN** its docking markers are shown and an arrow can be drawn from one of them

### Requirement: Editing text with the on-screen keyboard
While text is edited on a touch screen, the edited element SHALL stay visible above the on-screen keyboard, and the islands SHALL stay inside the part of the window the keyboard leaves free. When the keyboard closes, the view SHALL stay where it is.

#### Scenario: Note near the bottom
- **WHEN** an editor starts editing a sticky note near the bottom of a phone screen and the keyboard opens
- **THEN** the view moves so that the whole note lies above the keyboard

#### Scenario: Typing a long text
- **WHEN** the edited text grows below the edge of the free area while typing
- **THEN** the view follows so that the caret stays visible

### Requirement: The browser keeps out of the board
Gestures on the board SHALL NOT zoom or scroll the page, refresh it or go back in the history. A double tap on an island SHALL NOT zoom the page. Outside the board the browser's own zoom SHALL keep working.

#### Scenario: Pinch on iOS Safari
- **WHEN** a user pinches on the board in Safari on an iPad
- **THEN** only the board zooms, and the page itself keeps its scale

#### Scenario: Pull down on the board
- **WHEN** a user drags one finger downwards from the top of the board with the move tool
- **THEN** the view moves and the page is not reloaded

#### Scenario: Zooming the settings page
- **WHEN** a user pinches on the settings page
- **THEN** the browser zooms the page as usual
