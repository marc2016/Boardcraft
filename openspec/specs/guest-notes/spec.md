# guest-notes Specification

## Purpose

Lets people without an account add sticky notes to a board from their phone, by scanning the QR code of a note inbox on the board; their notes land in the inbox's landing zone for everybody on the board.

## Requirements

### Requirement: Note inbox element
A board SHALL offer a note inbox: an element with a frame, a one-line label, a QR code area and a landing zone, in one of the shape colours. A new inbox SHALL have the label "Add your notes" and SHALL be closed.
#### Scenario: New inbox is closed
- **WHEN** an inbox is placed
- **THEN** it shows no QR code until an editor opens it

### Requirement: Editing an inbox
Editors and the owner SHALL place an inbox with the "Note inbox" tool and SHALL select, move, resize, recolour, reorder, duplicate and delete it like other elements; the label SHALL be edited like the text of a shape. Viewers SHALL see inboxes, including the QR code of an open one, and SHALL not change them.

#### Scenario: Placing an inbox
- **WHEN** an editor chooses the "Note inbox" tool and clicks on the board
- **THEN** a closed inbox labelled "Add your notes" appears there for everybody, with an empty landing zone and an "Open for guests" control for editors

#### Scenario: Viewer
- **WHEN** a viewer tries to drag, resize or open an inbox
- **THEN** nothing changes

### Requirement: Opening and closing an inbox
The owner and editors SHALL be able to open a closed inbox for 30 minutes, 2 hours or 1 day, 2 hours being the default, and SHALL be able to close an open inbox at any time. Opening SHALL create a new secret link for this inbox; closing, or the end of the chosen time, SHALL end that link at once. While open, the inbox SHALL show the QR code of its link and the time left to everybody on the board, and editors SHALL be able to copy the link. While closed, it SHALL show no QR code and no link.

#### Scenario: Open
- **WHEN** an editor opens an inbox for 2 hours
- **THEN** everybody on the board sees its QR code and "Open, 2 h left", and the editor can copy its link

#### Scenario: Close
- **WHEN** an editor closes an open inbox
- **THEN** the QR code disappears for everybody, and a guest who opens the old link is told that the inbox is closed

#### Scenario: Time runs out
- **WHEN** the time an inbox was opened for has passed
- **THEN** the inbox is closed as if an editor had closed it

#### Scenario: New link on reopening
- **WHEN** an editor closes an inbox and opens it again
- **THEN** it shows a different QR code, and the earlier link stays closed

### Requirement: Inbox links stay with their element
An inbox link SHALL belong to exactly one inbox element of one board. Deleting the inbox SHALL end its link; bringing it back with undo SHALL bring it back closed. A copy of an inbox made by duplicating it, copying or pasting it, duplicating its board or creating a board from a template SHALL be closed and SHALL have no link.

#### Scenario: Duplicate
- **WHEN** an editor duplicates an open inbox
- **THEN** the copy is closed, and the original keeps its link

#### Scenario: Delete
- **WHEN** an editor deletes an open inbox
- **THEN** a guest who opens its link is told that the inbox is closed

### Requirement: Guest page
Opening the link of an inbox SHALL show a page that works without signing in and fits a phone screen. For an open inbox it SHALL show the board's name, the inbox label and a stack of sticky notes with a text field, a choice of the six note colours and a "Send" button. It SHALL show nothing else of the board: no elements, no members and no other guests' notes. For a closed inbox, or a link that does not exist, it SHALL say only that the inbox is closed, the same in both cases.

#### Scenario: Open link
- **WHEN** somebody without an account scans the QR code of an open inbox on the board "Retro week 50"
- **THEN** their phone shows "Retro week 50", the inbox label and an empty yellow note ready for typing

#### Scenario: Unknown link
- **WHEN** somebody opens a link that never belonged to an inbox
- **THEN** the page says that the inbox is closed and shows no board name

### Requirement: Sending a note
A guest SHALL write up to 500 characters on the top note of the stack and send it with "Send". On success the note SHALL leave the stack in an animation, the next note SHALL be empty and in the same colour, and the page SHALL count the notes sent from this device. An empty note SHALL not be sent. When sending fails, the text SHALL stay on the note and the page SHALL say why: the inbox closed, a limit was reached, or the connection failed.
#### Scenario: Empty note
- **WHEN** a guest taps "Send" on an empty note
- **THEN** nothing is sent

#### Scenario: Send
- **WHEN** a guest types "More breaks" on a pink note and taps "Send"
- **THEN** the note leaves the stack, an empty pink note takes its place, and the page shows "1 note sent"

#### Scenario: Inbox closed meanwhile
- **WHEN** a guest sends a note after the inbox was closed
- **THEN** the note stays on the phone with its text, and the page says that the inbox is closed

### Requirement: Guest page access
The guest SHALL be able to write and send notes by keyboard alone. With reduced motion, a sent note SHALL leave the stack without the animation.

#### Scenario: Keyboard
- **WHEN** a guest types a note and presses Tab to "Send" and then Enter
- **THEN** the note is sent

#### Scenario: Reduced motion
- **WHEN** a guest who prefers reduced motion sends a note
- **THEN** the next note appears without the note flying away

### Requirement: Guest name
The guest page SHALL ask once for an optional name of up to 40 characters, which the guest can change later on the page. The device SHALL remember it for the next visit. Notes sent with a name SHALL show it on the board in small type at the bottom of the note; notes without one SHALL show no name.

#### Scenario: With name
- **WHEN** a guest enters "Lena" and sends "Daily too long"
- **THEN** the note on the board reads "Daily too long" and shows "Lena" at its bottom

#### Scenario: Anonymous
- **WHEN** a guest skips the name and sends a note
- **THEN** the note on the board shows only its text

### Requirement: Notes land in the landing zone
A sent note SHALL appear on the board as an ordinary sticky note in the colour chosen, inside the inbox's landing zone, live for everybody on the board. Notes SHALL fill the zone in a grid, row by row, in the first cell that no note covers, and SHALL lie above the inbox. When no cell is free, the inbox SHALL grow downward by one row before the note is placed.
#### Scenario: Above the inbox
- **WHEN** a note lands in an inbox
- **THEN** it lies above the inbox and above every other element

#### Scenario: Arriving notes
- **WHEN** three guests send a note each to an empty inbox
- **THEN** everybody on the board sees three notes appear side by side in the first row of the landing zone

#### Scenario: Zone full
- **WHEN** a guest sends a note to an inbox whose landing zone has no free cell
- **THEN** the inbox grows by one row and the note appears in the new row

#### Scenario: Moved away
- **WHEN** an editor drags a guest note out of the landing zone and another guest sends a note
- **THEN** the new note takes the cell that became free

### Requirement: Guest notes are ordinary notes
Once on the board, a guest note SHALL be moved, edited, reacted to and deleted like any other note. It SHALL not be part of any member's undo history.

#### Scenario: Undo
- **WHEN** a guest note arrives and an editor then presses undo
- **THEN** the editor's own last step is taken back and the guest note stays

### Requirement: Limits for guests
The server SHALL accept a guest note only for an open inbox, with a text of 1 to 500 characters, a note colour and a name of at most 40 characters. It SHALL accept at most 10 notes per minute from one guest device and at most 30 per minute from one network address, and at most 300 notes per opening of an inbox. The board's own limit on elements SHALL also apply. A refused note SHALL change nothing on the board and SHALL be answered with the reason, without telling anything about the board.

#### Scenario: Too fast
- **WHEN** one phone sends its eleventh note within a minute
- **THEN** that note is refused, the page says to wait a moment, and the board does not change

#### Scenario: Inbox full
- **WHEN** an inbox already received 300 notes since it was opened
- **THEN** further notes are refused, and the page says that the inbox takes no more notes

#### Scenario: Too long
- **WHEN** a note of 501 characters is sent
- **THEN** it is refused and the board does not change
