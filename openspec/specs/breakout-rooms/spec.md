# breakout-rooms Specification

## Purpose

TBD - created by archiving change add-breakout-rooms. Update Purpose after archive.

## Requirements

### Requirement: Room elements
An editor or the owner SHALL be able to place a room on a board: a named frame with a light tint that marks an area. A room SHALL lie below every other element, show its name at its top left, and be moved, resized, copied and deleted like a shape. It SHALL be grabbed by its name or its edge, so that a press inside it selects and pans as on the empty board. Its name SHALL have up to 40 characters; a blank name SHALL show as "Room".

#### Scenario: Place a room
- **WHEN** an editor creates one room in the breakout dialog on an empty board
- **THEN** a frame named "Room 1" appears, below any element, for everybody

#### Scenario: Rename
- **WHEN** the editor double-clicks the name and types "Ideas"
- **THEN** everybody sees the room named "Ideas"

#### Scenario: Inside a room
- **WHEN** an editor drags from an empty spot inside a room
- **THEN** a selection frame is drawn and the room stays where it is

### Requirement: Elements inside a room move with it
An element whose middle lies inside a room SHALL move along when the room is moved, as one undo step. Resizing a room SHALL NOT move elements. A room SHALL NOT be placed inside another room.

#### Scenario: Move a room
- **WHEN** an editor drags a room with three sticky notes in it
- **THEN** the notes move with it, and one undo puts all four back

### Requirement: Rooms are checked and stored by the server
The server SHALL accept a room only with a one-line name of up to 40 characters, a width of at least 400 and a height of at least 300, and a known colour, and SHALL refuse it otherwise.

#### Scenario: Name too long
- **WHEN** a room with a name of 41 characters reaches the server
- **THEN** the server refuses it and the board stays as it was

### Requirement: Creating several rooms at once
An editor or the owner SHALL be able to create 1 to 12 rooms in one step in the breakout dialog, placed in rows of up to four next to the board's content. With elements selected, the selection SHALL be copied into each new room, which is made big enough to hold it. Creating rooms SHALL be one undo step.

#### Scenario: Four rooms with an exercise
- **WHEN** an editor selects a table and chooses "Create rooms" with 4
- **THEN** four rooms "Room 1" to "Room 4" appear next to the content, each with a copy of the table, and the view glides there

### Requirement: Assigning people to rooms
The owner and editors SHALL be able to assign every person on the board, guests included, to a room in the breakout dialog, by hand or with "Shuffle", which spreads everybody present evenly and at random. Assignments SHALL be stored per board and seen by every owner and editor.

#### Scenario: Shuffle
- **WHEN** 9 participants are on a board with 3 rooms and the facilitator presses "Shuffle"
- **THEN** each room holds 3 of them, and the facilitator stays unassigned

#### Scenario: Viewer cannot assign
- **WHEN** the connection of a viewer sends an assignment
- **THEN** the server refuses it and nothing changes

### Requirement: Starting a breakout
The owner or an editor SHALL be able to start a breakout with at least one room and a duration of 5, 10, 15 or 20 minutes or none. On start every assigned person's view SHALL glide to fit their room, following a person SHALL end, and with a duration the board timer SHALL start.

#### Scenario: Start with 15 minutes
- **WHEN** the facilitator starts the breakout with 15 minutes
- **THEN** each participant's view glides to their room, the board timer shows 15:00, and their bar shows the room's name

### Requirement: The breakout bar
While a breakout runs, an assigned person SHALL see a bar below the board timer with their room's name and "Back to my room", which glides the view back to the room; the timer above it shows the time left. The owner and editors SHALL see "Breakout running", a menu of the rooms to jump into, and "Bring everyone back".

#### Scenario: Wandering off
- **WHEN** a participant pans to another room and presses "Back to my room"
- **THEN** their view glides back to fit their own room

#### Scenario: Facilitator visits
- **WHEN** the facilitator chooses "Room 3" in the bar's menu of rooms
- **THEN** their view glides to room 3

### Requirement: Other rooms stay open
During a breakout people SHALL be able to look at and edit every part of the board, other rooms included.

#### Scenario: Peeking
- **WHEN** a participant of room 1 moves a note in room 2
- **THEN** the note moves for everybody

### Requirement: Late comers and reconnects
A person who opens the board during a breakout and has a room SHALL be taken to it. A person without one, other than the facilitator who started it, SHALL be assigned to the room with the fewest people present and taken there.

#### Scenario: Reload
- **WHEN** a participant of room 2 reloads the page
- **THEN** their view glides to room 2 and the bar shows it again

#### Scenario: Late comer
- **WHEN** a guest joins while rooms 1 and 2 hold 3 people and room 3 holds 2
- **THEN** the guest is placed in room 3, taken there, and the facilitator sees them there in the dialog

### Requirement: Moving people during a breakout
The owner and editors SHALL be able to move a person to another room while a breakout runs; that person's view SHALL glide to the new room and their bar SHALL change.

#### Scenario: Move a person
- **WHEN** the facilitator moves Ada from room 1 to room 2
- **THEN** Ada's view glides to room 2 and her bar shows its name

### Requirement: Time is up
When the board timer of a breakout ends, everybody SHALL see "Time's up" in the bar. Nobody SHALL be moved until the facilitator brings them back.

#### Scenario: End of the time
- **WHEN** the 15 minutes run out
- **THEN** every bar shows "Time's up" and the views stay where they are

### Requirement: Bringing everyone back
The owner or an editor SHALL be able to end the breakout with "Bring everyone back". The server SHALL delete the breakout and stop its timer if it still runs, and every person's view SHALL glide to the facilitator's view.

#### Scenario: Back together
- **WHEN** the facilitator presses "Bring everyone back"
- **THEN** every view glides to what the facilitator sees, and the bars disappear

### Requirement: Deleting a room during a breakout
When a room is deleted during a breakout, its people SHALL become unassigned and keep their view.

#### Scenario: Room deleted
- **WHEN** an editor deletes room 2 while 3 people are in it
- **THEN** the dialog shows them under "Not in a room" and their bars say so

### Requirement: The breakout is stored per board
A board SHALL have at most one breakout. It SHALL be kept while the board is closed, SHALL NOT be part of the history or undo, and SHALL end on its own 12 hours after it started.

#### Scenario: Two start at once
- **WHEN** two editors start a breakout at the same moment
- **THEN** the first start runs and the other person sees it running

#### Scenario: Forgotten breakout
- **WHEN** a board is opened 13 hours after a breakout was started and never ended
- **THEN** no breakout runs
