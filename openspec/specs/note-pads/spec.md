# note-pads Specification

## Purpose

Note pads on a board, from which editors tear off ordinary sticky notes of the pad's colour and size, like a real Post-it pad.

## Requirements

### Requirement: Placing a note pad
An editor SHALL be able to place a note pad with the tool "Note pad" (shortcut B) in any of the six note colours. A pad SHALL show a sheet in its colour with the rounded corners of a note, the edges of further sheets below it without frame lines, and a glued strip on top a shade darker than the sheet with a grip in its middle. A dotted line SHALL mark where a sheet tears off and a faint plus on the sheet SHALL show that a note can be taken. A pad SHALL have no text.

#### Scenario: Placing a pad
- **WHEN** an editor chooses Note pad and clicks on the board
- **THEN** a yellow note pad of the size of a new note lies there, selected

#### Scenario: Look of a pad
- **WHEN** a board holds a blue note pad
- **THEN** it shows a rounded blue sheet with darker sheet edges below, a darker strip with grip dots on top, a dotted tear line and a faint plus, and no frame lines

### Requirement: Tearing off a note
Dragging from the sheet of a pad SHALL create a new empty note of the pad's colour and size that follows the pointer, lies where it is let go and opens for writing. The new note SHALL be an ordinary sticky note, like every other note on the board. The pad SHALL stay where it was. Dropped over another note, the new note SHALL go onto that note's stack. Each tear SHALL be one step that undo reverts. Viewers SHALL NOT tear notes off.

#### Scenario: Dragging a note off the pad
- **WHEN** an editor presses on the sheet of a blue pad, drags 300 to the right and lets go
- **THEN** a new blue note lies there and is being written, and the pad has not moved

#### Scenario: Undoing a tear
- **WHEN** an editor tears off a note and then undoes
- **THEN** the note is gone and the pad is as before

#### Scenario: Tearing onto a note
- **WHEN** an editor tears off a note and lets go over another note
- **THEN** the new note lies on top of that note in a stack

#### Scenario: A viewer
- **WHEN** a viewer drags on a pad
- **THEN** no note is created

### Requirement: Tearing off from the keyboard
For one selected pad, "Tear off a note" in the selection bar and menu, and Enter, SHALL put a new note of its colour and size beside the pad, select it and open it for writing.

#### Scenario: Enter on a pad
- **WHEN** an editor selects a pad and presses Enter
- **THEN** a new note of the pad's colour lies beside the pad and is being written

### Requirement: Moving and changing a pad
A click on a pad SHALL select it. A pad SHALL be moved by dragging its glued strip, with the arrow keys, or together with other selected elements, and SHALL be resized, recoloured, copied and deleted like a note. Notes torn off later SHALL take its new colour and size. A locked pad SHALL still give notes, but SHALL NOT be moved, changed or deleted.

#### Scenario: Moving by the strip
- **WHEN** an editor drags the glued strip of a pad
- **THEN** the pad moves and no note is created

#### Scenario: Changing the colour
- **WHEN** an editor makes a yellow pad green and tears off a note
- **THEN** the new note is green

#### Scenario: A locked pad
- **WHEN** an editor drags the sheet of a locked pad
- **THEN** a new note is torn off and the pad stays locked in place

### Requirement: How a pad is stored
A pad SHALL be stored as an element of type `pad` with a box and a note colour. The server SHALL refuse a pad with another colour, keep its lock and group, never store a rotation for it, and keep pads in board files.

#### Scenario: Wrong colour
- **WHEN** a client sends a pad in the shape colour teal
- **THEN** the server refuses the element
