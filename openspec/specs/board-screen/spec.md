# board-screen Specification

## Purpose

Defines the screen of one board: the canvas across the whole window and the islands above it with the board's menu, the people present, history and zoom, the toolbar with its flyouts and the bar at the selection, on wide and narrow screens and for keyboard users.

## Requirements

### Requirement: The canvas fills the window
The page of a board SHALL show the canvas across the whole window, without the sidebar. Everything else floats above it as islands in the corners and at the edges, in the look of the app's other floating surfaces.

#### Scenario: Opening a board
- **WHEN** a member opens a board
- **THEN** the canvas fills the window and the islands lie above it

#### Scenario: Islands follow the glass look
- **WHEN** the glass look is on, off, or overridden by the system
- **THEN** the islands are translucent or opaque like every other floating surface

### Requirement: Board island
The island at the top left SHALL show the logo as the way back to the overview, and the board's name with a menu: rename, background, export as image, board settings. What needs a role SHALL only be offered to that role.

#### Scenario: Back to the overview
- **WHEN** a user activates the logo
- **THEN** the overview is shown

#### Scenario: Menu of the board
- **WHEN** an editor opens the menu at the board's name
- **THEN** it offers "Rename", the background, "Export as image" and "Board settings"; a viewer is offered the export and the board settings

### Requirement: People island
The island at the top right SHALL show who is on the board and a "Share" button that opens the board settings. While the board is not connected, it SHALL say so.

#### Scenario: Share
- **WHEN** a user activates "Share"
- **THEN** the board settings open over the board, and the focus returns to the button when they close

#### Scenario: Reconnecting
- **WHEN** the connection to the server is lost
- **THEN** the island shows "Reconnecting…" until it is back

### Requirement: Toolbar
One floating toolbar SHALL offer the tools select, move the view, sticky note, shape, text, pen and arrow, each with an icon, a name and a key. It lies at the bottom centre, and the user SHALL be able to drag it to another edge of the window, where it snaps into place; the choice is kept on the device. Viewers get select and move the view only.

#### Scenario: Choosing a tool
- **WHEN** a user activates a tool or presses its key
- **THEN** it is marked as chosen and the pointer on the board acts accordingly

#### Scenario: Moving the toolbar
- **WHEN** a user drags the toolbar towards the left edge and lets go
- **THEN** it snaps to the left edge, upright, and is there again after reloading

#### Scenario: After placing an element
- **WHEN** a sticky note, a shape, a text or an arrow has been placed
- **THEN** the select tool is chosen again; the pen stays chosen

### Requirement: Flyouts instead of a second toolbar
Choosing the sticky-note tool or the shape tool SHALL open a small flyout next to the toolbar with the colours or the shapes. An element is placed with a click on the board or dragged from the flyout onto the board.

#### Scenario: Choosing a colour
- **WHEN** a user chooses the sticky-note tool
- **THEN** a flyout with six colours opens, and the chosen one is used for the next note

#### Scenario: Dragging from the flyout
- **WHEN** a user drags a shape from the flyout onto the board
- **THEN** the shape is placed where it is dropped

### Requirement: Bar at the selection
While elements are selected and not being moved, a small bar next to the selection SHALL offer colour, duplicate, bring to front, send to back and delete. Where it applies to what is selected it SHALL also offer filling a shape, the arrowhead of a line, the form of a line (straight or elbow) and the size of a text. The bar SHALL not cover the markers of the docking points of the selection.

#### Scenario: Bar appears
- **WHEN** an editor selects an element
- **THEN** the bar appears next to it and stays inside the window

#### Scenario: Form of a line
- **WHEN** an editor selects an arrow
- **THEN** the bar offers "Straight" and "Elbow" with the arrow's form marked as chosen, and both can be reached with the keyboard and have a name

#### Scenario: Bar keeps clear of the markers
- **WHEN** an editor selects a single shape and the bar lies above it
- **THEN** the top marker of the shape stays visible and can be dragged

### Requirement: History and zoom island
The history and zoom island SHALL offer undo, redo, zoom out, the zoom level and zoom in. Undo and redo are unavailable when there is nothing to undo or redo. Its place is the bottom left corner; in a window narrower than 1024 px with the toolbar at the bottom it lies below the board's island at the top left instead, so that the toolbar and its flyout have the bottom to themselves.

#### Scenario: Nothing to undo
- **WHEN** a person has not changed anything yet
- **THEN** "Undo" and "Redo" are shown as unavailable

### Requirement: Board screen is usable with a keyboard and readable
Every control on the islands SHALL be reachable with the keyboard, have a name and show a visible focus mark. Text on the islands SHALL meet a contrast of at least 4.5:1 over every background of the board and over elements beneath them.

#### Scenario: Tab order
- **WHEN** a user moves through the board screen with Tab
- **THEN** every control of the islands is reached and marked

#### Scenario: Island over a dark element
- **WHEN** an island lies over an element of the board
- **THEN** its text stays readable

### Requirement: Board screen on narrow screens
On a narrow screen the islands SHALL stay inside the window and leave the canvas usable.

#### Scenario: Phone
- **WHEN** a board is opened on a phone-sized screen
- **THEN** no island reaches beyond the window and none covers another

#### Scenario: Flyout on a phone
- **WHEN** a tool with a flyout is chosen on a phone-sized screen
- **THEN** the flyout covers no island

#### Scenario: Lost connection on a phone
- **WHEN** the connection is lost on a phone-sized screen
- **THEN** a sign with the name "Reconnecting…" takes the place of the words and covers no island
