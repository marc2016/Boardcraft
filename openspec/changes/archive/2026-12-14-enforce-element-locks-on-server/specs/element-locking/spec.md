## MODIFIED Requirements

### Requirement: The lock is stored with the element
The server SHALL keep the field `locked` in the data of every element type when it is `true` and SHALL drop it otherwise, and SHALL pass it on to everybody on the board. Changing an entry of a to-do list SHALL keep the lock of the list.

#### Scenario: A lock that is not true
- **WHEN** a browser sends a note whose data has `locked` set to `"yes"`
- **THEN** the server stores and passes on the note without `locked`

#### Scenario: Ticking a locked list
- **WHEN** an editor ticks an entry of a locked to-do list
- **THEN** the list is stored with the entry ticked and still locked

## ADDED Requirements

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
