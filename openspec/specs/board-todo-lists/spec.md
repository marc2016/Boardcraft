# board-todo-lists Specification

## Purpose

To-do lists as elements of a board: a card with entries that people tick off, write and reorder together, live and without overwriting each other's changes.

## Requirements

### Requirement: To-do lists on a board
A board SHALL offer to-do lists as an element type of their own. A list SHALL have a place, a width, one of the six sticky-note colours, an optional title of at most 200 characters, a choice whether done entries are hidden, and an ordered list of at most 200 entries. Each entry SHALL have an id of its own, a text of at most 1,000 characters and whether it is done. The height of a list SHALL follow from its title and entries at its width, as the height of free text follows from its text.

#### Scenario: Height follows the entries
- **WHEN** an editor adds a third entry to a list with two entries
- **THEN** the list grows downwards by one line, and making it narrower lets long entries wrap and the list grow further

#### Scenario: Working with a list like other elements
- **WHEN** an editor moves, resizes the width of, changes the colour of, duplicates or deletes a list, or docks a line to it
- **THEN** it behaves like a sticky note in each case, and a duplicate holds the same entries with new ids

### Requirement: Placing a list
Editors and the owner SHALL be able to place a list with the toolbar tool "To-do list" or the key `K`. A new list SHALL be yellow, without title, with one empty entry, and SHALL open for writing. Where the screen is too small for every tool, the tool SHALL be in the toolbar's menu "More tools".

#### Scenario: Placing a list
- **WHEN** an editor chooses "To-do list" in the toolbar and clicks on the board
- **THEN** a yellow list with one empty entry appears there and the entry is ready for typing

#### Scenario: Placing a list on a phone
- **WHEN** an editor on a phone opens "More tools" in the toolbar and chooses "To-do list"
- **THEN** the next tap on the board places a list

### Requirement: Ticking an entry
A click or tap on the box of an entry SHALL tick the entry, or take the tick back when it is done, for editors and the owner, without selecting the list first and without starting a drag. A done entry SHALL be shown struck through and greyed. When a list is selected, its boxes SHALL be reachable with Tab and ticked with Space, and each box SHALL be announced to screen readers as a checkbox with the entry's text and its state.

#### Scenario: Ticking with a click
- **WHEN** an editor clicks the box of an open entry in a list that is not selected
- **THEN** the entry is done and struck through, and the selection does not change

#### Scenario: Taking the tick back
- **WHEN** an editor taps the box of a done entry on a touch screen
- **THEN** the entry is open again

#### Scenario: Ticking with the keyboard
- **WHEN** an editor selects a list, moves to the second box with Tab and presses Space
- **THEN** the second entry is done, and a screen reader announces it as a checked checkbox

### Requirement: Writing a list
Double-clicking a list or pressing Enter while it is selected SHALL open its entries and title for writing, and Escape or a click outside SHALL close it. Removing the last entry SHALL leave one empty entry.

#### Scenario: Opening and closing
- **WHEN** an editor double-clicks a list, types a title and presses Escape
- **THEN** the list shows the title and is no longer open for writing

### Requirement: Keys while writing a list
While a list is open for writing, Enter at the end of an entry SHALL add an empty entry below it and move there, Enter elsewhere SHALL split the entry at the cursor, Backspace in an empty entry SHALL remove it and move to the end of the entry above, and arrow up and down SHALL move between entries.

#### Scenario: Adding entries with Enter
- **WHEN** an editor types "Book room", presses Enter, types "Send invite" and presses Escape
- **THEN** the list holds the two entries in this order

#### Scenario: Removing an empty entry
- **WHEN** an editor presses Backspace in an empty entry below "Book room"
- **THEN** the empty entry is gone and the cursor is at the end of "Book room"

### Requirement: Reordering entries
Editors and the owner SHALL be able to move an entry to another place in its list by dragging its handle, with a mouse or a finger, and while writing with Alt + arrow up and Alt + arrow down. Moving SHALL keep the entry's text, state and id.

#### Scenario: Dragging an entry
- **WHEN** an editor drags the handle of the third entry above the first
- **THEN** the entry is first, and the others keep their order

#### Scenario: Reordering with the keyboard
- **WHEN** an editor writing in the second entry presses Alt + arrow up
- **THEN** the entry becomes the first and the cursor stays in it

### Requirement: Progress and hiding done entries
The header of a list SHALL show how many of its entries are done, such as "3 of 5", next to its title, for lists with at least one entry that is not empty. Editors and the owner SHALL be able to hide the done entries of a list and show them again; the choice SHALL be stored with the list and seen by everybody. While done entries are hidden, the header SHALL say how many are hidden, and the list SHALL be only as high as the entries shown.

#### Scenario: Progress
- **WHEN** two of five entries of a list are done
- **THEN** its header shows "2 of 5"

#### Scenario: Hiding done entries
- **WHEN** an editor chooses "Hide done" for that list
- **THEN** the two done entries are hidden for everybody on the board, the list shrinks to three entries and the header says that two are hidden

### Requirement: Changes of entries are shared without overwriting
Ticking, writing, adding, removing and moving an entry SHALL reach everybody on the board like any other change. A change of one entry SHALL change only that entry on the server, so that changes of different entries of the same list by different people at the same time all take effect. Moving, resizing or recolouring a list SHALL NOT undo changes of its entries made at the same time by others. A change of an entry that has been removed in the meantime SHALL change nothing.

#### Scenario: Two people tick at the same time
- **WHEN** two editors tick two different entries of the same list at the same moment
- **THEN** both entries are done for everybody

#### Scenario: Ticking while somebody moves the list
- **WHEN** one editor drags a list while another ticks an entry of it
- **THEN** the list ends at its new place with the entry done

#### Scenario: Ticking a removed entry
- **WHEN** one editor removes an entry while another ticks it
- **THEN** the entry is gone for everybody and nothing else in the list changes

### Requirement: Concurrent writing in one entry
When two people write in the same entry at the same time, the entry SHALL end with the text of the one whose change reached the server last.

#### Scenario: Two people write in one entry
- **WHEN** two editors change the text of the same entry at the same moment
- **THEN** everybody ends with the same text, that of the change the server received last

### Requirement: Undo of a change of an entry
Ticking or taking back a tick, adding, removing and moving an entry, writing in one entry until the entry is left, writing the title and hiding or showing done entries SHALL each be one step in the history of the person who did it. Undoing such a step SHALL take back only that change and SHALL leave the changes of others to the list as they are. Undoing the removal of an entry SHALL bring it back at its place with its text, state and id.

#### Scenario: Undoing a tick
- **WHEN** an editor ticks an entry, somebody else then ticks another entry, and the editor undoes
- **THEN** the editor's entry is open again and the other entry stays done

#### Scenario: Undoing a removal
- **WHEN** an editor removes the entry "Send invite" and undoes
- **THEN** "Send invite" is back at its place with the state it had

### Requirement: Who may change a list
Editors and the owner SHALL be able to tick and change lists. Viewers SHALL see lists, their progress and every change live, but SHALL NOT be able to tick, write, reorder or hide entries; the boxes SHALL be shown but not act for them, and the server SHALL refuse such changes from them.

#### Scenario: A viewer clicks a box
- **WHEN** a viewer clicks the box of an entry
- **THEN** nothing changes

#### Scenario: A viewer's change sent anyway
- **WHEN** a viewer's browser sends a change of an entry to the server
- **THEN** the server refuses it and the list stays as it was

### Requirement: To-do lists are checked and stored by the server
The server SHALL accept a to-do list only with a valid place and width, one of the six sticky-note colours, a title of at most 200 characters, at most 200 entries, each with a valid and unique id, a text of at most 1,000 characters and a done state. It SHALL drop every other field. A change of an entry SHALL be refused when it is not valid or when it would break these limits.

#### Scenario: Too many entries
- **WHEN** a browser adds a 201st entry to a list
- **THEN** the server refuses the change and the list keeps 200 entries

#### Scenario: Unknown fields
- **WHEN** a browser sends a list whose entries carry a field the server does not know
- **THEN** the list is stored and passed on without that field

### Requirement: Storing a whole list keeps its entries
When a list that already exists is stored again as a whole, the server SHALL keep its stored entries and take only the other fields. A new list, a duplicate and a list brought back by undo SHALL be stored with the entries sent.

#### Scenario: A move carries old entries
- **WHEN** a browser stores a moved list whose entries are older than those on the server
- **THEN** the list is at its new place with the entries the server had

#### Scenario: Undoing a deletion
- **WHEN** an editor deletes a list and undoes
- **THEN** the list is back with the entries it had when it was deleted

### Requirement: Pictures of a board show to-do lists
The board preview and exported pictures of a board SHALL show to-do lists as they look on the board: title, progress, boxes, entries, struck-through done entries and, when done entries are hidden, only the open ones.

#### Scenario: Exporting a board with a list
- **WHEN** an editor exports a board with a list of which two entries are done as PNG
- **THEN** the picture shows the list with its header "2 of 5" and the two done entries struck through
