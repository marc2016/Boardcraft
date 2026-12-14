# element-locking Specification

## Purpose

Defines locked elements: elements that editors fix in place so that they cannot be moved, changed or deleted by accident until someone unlocks them, while the board around them stays easy to work on.

## Requirements

### Requirement: Locking and unlocking elements
An editor or the owner SHALL be able to lock the selected elements and to unlock them, from the bar at the selection, from the selection's context menu and with Ctrl+Shift+L (⌘⇧L on Apple devices). Every element type SHALL be lockable. Locking and unlocking SHALL be shared with everybody on the board and SHALL be one step that can be undone. Viewers SHALL NOT be able to lock or unlock.

#### Scenario: Locking an image
- **WHEN** an editor selects an image and activates "Lock" in the bar at the selection
- **THEN** the image is locked for everybody who has the board open, also after reloading

#### Scenario: Unlocking with the keyboard
- **WHEN** an editor selects a locked note and presses Ctrl+Shift+L
- **THEN** the note is unlocked

#### Scenario: Undoing a lock
- **WHEN** an editor locks a shape and activates "Undo"
- **THEN** the shape is unlocked again

#### Scenario: A viewer
- **WHEN** a viewer selects a locked element
- **THEN** no "Lock" or "Unlock" is offered and the shortcut does nothing

### Requirement: A mixed selection
When some selected elements are locked and some are not, "Lock" SHALL be offered and SHALL lock the unlocked ones. "Unlock" SHALL be offered when every selected element is locked. Every other action on a mixed selection SHALL apply to its unlocked elements only.

#### Scenario: Locking the rest
- **WHEN** an editor selects a locked shape and an unlocked note and activates "Lock"
- **THEN** both are locked

#### Scenario: Colouring a mixed selection
- **WHEN** an editor selects a locked note and an unlocked note and chooses blue
- **THEN** the unlocked note turns blue and the locked note keeps its colour

### Requirement: A lock stops changes to the element
A locked element SHALL NOT be moved, resized, nudged, aligned, distributed, reordered, recoloured, retyped, given other line or text options, drawn on with the pen, dropped into the bin or deleted, by anybody, until it is unlocked. Actions that would change only locked elements SHALL do nothing and SHALL record no step.

#### Scenario: Pressing Delete
- **WHEN** an editor selects a locked note and presses Delete
- **THEN** the note stays and nothing is added to the history

#### Scenario: Double-clicking a locked note
- **WHEN** an editor double-clicks a locked note
- **THEN** no text editing starts

#### Scenario: Drawing over a locked note
- **WHEN** an editor draws a stroke with the pen across a locked note
- **THEN** the stroke lies on the board as a free stroke and does not belong to the note

### Requirement: What still works on a locked element
Reacting to a locked note, using the controls of a locked timer, ticking and unticking entries of a locked to-do list, parking in a locked parking lot, and starting lines and connected copies from the docking points of a locked element SHALL keep working, because they do not change the element itself. A locked mind-map topic SHALL keep its text and SHALL NOT be dragged, but SHALL still be placed by the layout of its map.

#### Scenario: Reacting to a locked note
- **WHEN** a person reacts with a thumbs-up to a locked note
- **THEN** the reaction is shown on the note

#### Scenario: Starting a locked timer
- **WHEN** an editor starts a locked countdown
- **THEN** it runs for everybody

#### Scenario: A line from a locked shape
- **WHEN** an editor drags from a docking point of a locked shape to a note
- **THEN** a line from the shape to the note is drawn and the shape stays locked and in place

### Requirement: Selecting and dragging around locked elements
A click on a locked element SHALL select it, also together with other elements. A drag with the select tool that starts on a locked element SHALL draw a selection frame, as on the empty board. The selection frame and "Select all" SHALL leave locked elements out.

#### Scenario: Dragging on a locked background image
- **WHEN** an editor presses on a locked image that covers the board and drags across three notes on it
- **THEN** the image stays in place and the three notes are selected

#### Scenario: Select all
- **WHEN** an editor presses Ctrl+A on a board with five unlocked and two locked elements
- **THEN** the five unlocked elements are selected

### Requirement: Locked elements show their lock
A selected locked element SHALL show its selection outline without resize handles and a lock badge at its top-right corner, which SHALL also appear when the pointer is over it. For editors, the badge SHALL be a button named "Unlock". Screen readers SHALL hear "locked" in the name of a locked element. The exported image and the preview of the board SHALL NOT show the badge.

#### Scenario: Unlocking with the badge
- **WHEN** an editor activates the lock badge of a selected locked shape
- **THEN** the shape is unlocked and shows its resize handles

#### Scenario: Exporting a board with a locked element
- **WHEN** a person exports a board with a locked note as an image
- **THEN** the note appears as it would unlocked, without a badge

### Requirement: Copies start unlocked
Duplicating a locked element and making a connected copy from it SHALL make unlocked elements. A board made from a template SHALL keep the locks of the template's elements.

#### Scenario: Duplicating a locked note
- **WHEN** an editor selects a locked note and presses Ctrl+D
- **THEN** an unlocked copy of the note appears and is selected

#### Scenario: A board from a template
- **WHEN** a person makes a board from a template whose title image is locked
- **THEN** the title image is locked on the new board

### Requirement: Undo leaves locked elements alone
Undo and redo SHALL leave an element that is locked at that moment as it is, unless the change being undone or redone is its lock or unlock. A step whose changes are all skipped SHALL be taken off the history without effect.

#### Scenario: Undoing a move after someone locked the element
- **WHEN** person A moves a shape, person B locks it, and person A activates "Undo"
- **THEN** the shape stays where it is and stays locked

### Requirement: The lock is stored with the element
The server SHALL keep the field `locked` in the data of every element type when it is `true` and SHALL drop it otherwise, and SHALL pass it on to everybody on the board. Changing an entry of a to-do list SHALL keep the lock of the list.

#### Scenario: A lock that is not true
- **WHEN** a browser sends a note whose data has `locked` set to `"yes"`
- **THEN** the server stores and passes on the note without `locked`

#### Scenario: Ticking a locked list
- **WHEN** an editor ticks an entry of a locked to-do list
- **THEN** the list is stored with the entry ticked and still locked

### Requirement: The server enforces locks
The server SHALL refuse, with the code `locked`, a change sent over the board connection or by an assistant that deletes a locked element or changes one in a way that a lock stops. Nothing of a refused message SHALL be stored. Unlocking an element without changing anything else SHALL be taken.

#### Scenario: A stale tab changes a locked note
- **WHEN** person A locks a note and person B's browser, which has not heard of the lock yet, sends the note with new text
- **THEN** the server refuses the change with `locked`, nobody sees the new text, and B's browser takes the board as it is

#### Scenario: Deleting a locked note
- **WHEN** a browser sends the deletion of a locked note together with an unlocked one
- **THEN** the server refuses it with `locked` and both notes stay

#### Scenario: Writing in a locked list
- **WHEN** an editor's browser sends a new text for an entry of a locked to-do list
- **THEN** the server refuses it with `locked`

### Requirement: What follows from other elements reaches locked elements
The server SHALL take a change that keeps an element locked and only moves it as a whole, changes its place in the order, places a note in or out of a table cell, resizes a table with its notes, unfolds a topic, or turns an end of a line whose element is gone into a free end. It SHALL refuse every other change of what a locked element is or says, such as its text, colour, size, form or options.

#### Scenario: A room carries a locked note
- **WHEN** an editor moves a room and the browser sends a locked note in it moved by as much
- **THEN** the server stores the note at its new place, still locked

#### Scenario: A free end for a locked line
- **WHEN** the note that a locked line points to is deleted and the browser sends the line with a free end where it was drawn
- **THEN** the server stores the line with the free end

#### Scenario: Moving one end of a locked line
- **WHEN** a browser sends a locked line with only one of its free ends moved
- **THEN** the server refuses it with `locked`
