# board-history Specification

## Purpose

TBD - created by archiving change board-time-machine. Update Purpose after archive.

## Requirements

### Requirement: Every accepted change becomes a step
While history is switched on for the instance and for the board, the server SHALL write every change to a board's elements that it accepts (created, changed, deleted or restored elements, and changes to a to-do list) as one step of the board's history. A step SHALL hold the elements it changed as they are after the change, who made it and when. A change the server refuses SHALL leave no step.

#### Scenario: Adding a note
- **WHEN** an editor adds a sticky note to a board
- **THEN** the board's history gains one step that holds the new note, the editor and the time

#### Scenario: Several elements at once
- **WHEN** an editor moves five selected elements and lets go
- **THEN** the history gains one step that holds those five elements

#### Scenario: Deleting
- **WHEN** an editor deletes an element
- **THEN** the history gains one step that marks the element as deleted

#### Scenario: History switched off
- **WHEN** an editor changes a board whose history is switched off, or while it is switched off for the instance
- **THEN** the history does not change

#### Scenario: Refused change
- **WHEN** a viewer's connection sends a change to an element
- **THEN** the history does not change

### Requirement: A dragged element makes one step
A move SHALL become a step only when it is stored, which is when the gesture ends; the positions passed on while dragging SHALL NOT become steps.

#### Scenario: Long drag
- **WHEN** an editor drags a note across the board for ten seconds and lets go
- **THEN** the history gains exactly one step for that move

### Requirement: What the history leaves out
The history SHALL cover the elements of a board only. Reactions, parked people, timers, cursors, selections, the board's name and its background SHALL NOT become steps.

#### Scenario: Reacting
- **WHEN** a member gives a sticky note 👍
- **THEN** the history does not change

### Requirement: The history starts with a full picture
The history of a board SHALL start with a full picture of its elements. A board that had no history yet SHALL get that picture, holding its elements as they were, right before the first step that is written for it.

#### Scenario: Board from before the update
- **WHEN** an editor changes a board that was last changed before history existed
- **THEN** its history starts with the board as it was before that change, followed by the change

#### Scenario: New board
- **WHEN** a user creates a board and adds a first note
- **THEN** its history starts with an empty board, followed by the note

### Requirement: Kept for 90 days
The server SHALL keep the steps of the last 90 days. Older steps SHALL be folded into the full picture the history starts with, so that the history begins later but every state it still shows stays the same.

#### Scenario: Old steps
- **WHEN** a board has steps from 100 days ago and from yesterday
- **THEN** after the next cleanup its history starts about 90 days ago, and the state shown at yesterday's step has not changed

### Requirement: History goes with the board
A board's history SHALL be removed together with the board. A duplicated board or a board made from a template SHALL start with a history of its own and SHALL NOT receive the history of the board it was made from.

#### Scenario: Duplicating
- **WHEN** an editor duplicates a board with a long history
- **THEN** the copy's history starts with the copied elements

### Requirement: Who sees the history
Every member of a board SHALL be able to open its history, viewers included. Anybody else SHALL be refused in the same way as for a board that does not exist.

#### Scenario: Viewer
- **WHEN** a viewer opens the history of a board
- **THEN** the time machine is shown

#### Scenario: Not a member
- **WHEN** a signed-in user who is not a member asks for a board's history
- **THEN** the request is refused as "not found"

### Requirement: Time machine
The time machine SHALL show the board read-only at one step of its history, with a slider over all steps, "Play" and "Pause", "Step back" and "Step forward", a choice of speed and the person and the time of the step shown. Playing SHALL show the steps one after the other, with the elements of each step briefly marked.

#### Scenario: Playing
- **WHEN** a member opens the time machine and presses "Play"
- **THEN** the board is built up step by step from the start of its history to now

#### Scenario: Jumping
- **WHEN** a member drags the slider to the middle
- **THEN** the board is shown as it was at that step, within a second, together with who made that step and when

#### Scenario: Stepping
- **WHEN** a member presses "Step forward" while paused
- **THEN** exactly the next step is shown and its elements are marked

#### Scenario: Read-only
- **WHEN** a member tries to select or change an element in the time machine
- **THEN** nothing is selected and nothing changes; panning and zooming still work

### Requirement: The time machine shows the history as it was when opened
The time machine SHALL show the history up to the moment it was opened. Changes that other people make meanwhile SHALL NOT move the shown state; leaving the time machine SHALL return to the live board with all those changes.

#### Scenario: Someone works on the board
- **WHEN** a member watches the history while another person adds notes to the board
- **THEN** the shown state does not change, and after leaving the time machine the new notes are on the board

### Requirement: Restoring a state
Owners and editors SHALL be able to restore the board to the state shown in the time machine, after a confirmation. The restore SHALL be one new change: it brings back the elements of that state and deletes the elements that were not there, it reaches everybody on the board and it becomes a step of the history. Viewers SHALL NOT be offered the restore.

#### Scenario: Restoring
- **WHEN** an editor restores the state of last Monday and confirms
- **THEN** the live board shows last Monday's elements, everybody on the board sees it, and the history gains one step for the restore

#### Scenario: Undoing a restore
- **WHEN** the editor presses "Undo" right after restoring
- **THEN** the board is as it was before the restore

#### Scenario: Viewer
- **WHEN** a viewer has the time machine open
- **THEN** no restore is offered

### Requirement: Images in the history stay available
An image that an element shows in a kept step SHALL NOT be cleaned up while that step is kept, so that the time machine and a restore can show it.

#### Scenario: Deleted image
- **WHEN** an editor deletes an image element and the image cleanup runs a day later
- **THEN** the time machine still shows the image at the steps before the delete

### Requirement: Administrators switch history on and off for the instance
An administrator SHALL be able to switch board history off and on again for the whole instance. It SHALL be on when an instance is set up and the setting SHALL survive a restart. While it is off, no board SHALL gain steps, nobody SHALL be offered the history or its switch on a board, and requests for a history SHALL be refused. Switching it off SHALL delete nothing.

#### Scenario: Switched off
- **WHEN** an administrator switches history off
- **THEN** changes to boards add no steps, the menu of a board offers no "History", and the board settings show no history switch

#### Scenario: Default
- **WHEN** a Boardcraft instance is set up
- **THEN** history is on

### Requirement: Owners switch history on and off for a board
While history is on for the instance, the owner of a board SHALL be able to switch history off and on again for that board in its settings. It SHALL be on for every board until the owner switches it off. While it is off for a board, the board SHALL gain no steps and its history SHALL NOT be offered to anybody. Switching it off SHALL delete nothing; kept steps age out after 90 days as usual.

#### Scenario: Owner switches off
- **WHEN** the owner switches history off in the settings of a board
- **THEN** the board's changes add no steps and its menu no longer offers "History"

#### Scenario: Others see the state
- **WHEN** an editor or a viewer opens the settings of a board
- **THEN** they see whether history is on, and cannot change it

#### Scenario: Copy
- **WHEN** an editor duplicates a board whose history is off
- **THEN** history is on for the copy

### Requirement: A gap in the history is one step
When history is switched on again for a board, after it was off for the instance or the board, the server SHALL write the board's elements as they are now as one step before the next change, so that the time machine shows everything that happened meanwhile as a single jump marked as such.

#### Scenario: Switched on again
- **WHEN** history was off for a week and the owner switches it on again and an editor then adds a note
- **THEN** the time machine shows the state before the pause, then one step marked "while history was off" with all changes of that week, then the new note
