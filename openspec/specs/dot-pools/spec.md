# dot-pools Specification

## Purpose

Dot pools on a board, from which people pull voting dots for dot voting, with their names or anonymously.

## Requirements

### Requirement: Placing a dot pool
An editor SHALL be able to place a dot pool with the tool "Dot pool" (key D). A new pool SHALL be the size of a new note, offer the colour blue and be anonymous. A pool SHALL show a strip on top with a mark for named or anonymous, and below it one column per colour holding a small pile of dots of that colour.

#### Scenario: Placing a pool
- **WHEN** an editor chooses Dot pool and clicks on the board
- **THEN** an anonymous pool with blue dots lies there, selected

### Requirement: Pulling a dot
Dragging from a column of a pool SHALL create a new dot of that column's colour, centred on the pointer, that follows it and lies where it is let go, above what lies there. The pool SHALL stay where it was. Each pull SHALL be one step that undo reverts. A locked pool SHALL still give dots. Viewers SHALL NOT pull dots. For one selected pool, Enter and "Take a dot" SHALL put a dot of its first colour beside it.

#### Scenario: Dragging a dot out
- **WHEN** an editor drags from the pink column of a pool 300 to the right and lets go
- **THEN** a pink dot lies there and the pool has not moved

#### Scenario: Undoing a pull
- **WHEN** an editor pulls a dot and then undoes
- **THEN** the dot is gone

#### Scenario: A viewer
- **WHEN** a viewer drags on a pool
- **THEN** no dot is created

### Requirement: Moving and changing a pool
A press on the strip of a pool SHALL move it. A pool SHALL be selected, resized, copied, deleted and locked like a note pad.

#### Scenario: Moving by the strip
- **WHEN** an editor drags the strip of a pool
- **THEN** the pool moves and no dot is created

### Requirement: Colours of a pool
For one selected pool, the selection bar SHALL offer the colours of shapes as toggles; a pool SHALL offer one to six colours, one column each, and the last colour SHALL NOT be switched off. Dots already on the board SHALL keep their colour.

#### Scenario: Adding a colour
- **WHEN** an editor switches on green for a blue pool
- **THEN** the pool shows a blue and a green column, and dragging from the green one pulls a green dot

#### Scenario: The last colour
- **WHEN** a pool offers only blue
- **THEN** blue cannot be switched off

### Requirement: Named or anonymous dots
For one selected pool, the selection bar SHALL offer the toggle "Show names on dots". A dot pulled from a named pool SHALL carry the display name of the person who pulled it (a guest's guest name), show its initials and give the full name on hover and to screen readers. A dot pulled from an anonymous pool SHALL carry no name. Changing the setting SHALL NOT change dots already on the board.

#### Scenario: A named dot
- **WHEN** Ada Lovelace pulls a dot from a named pool
- **THEN** the dot shows "AL" and its name says "Ada Lovelace"

#### Scenario: An anonymous dot
- **WHEN** someone pulls a dot from an anonymous pool
- **THEN** the dot carries no name and shows no initials

### Requirement: Voting anonymously unseen
While a person pulls a dot from an anonymous pool, and for 1.5 seconds after they let go, the others SHALL NOT see that person's pointer. An anonymous dot SHALL never be shown to the others as selected by someone. The board's history SHALL record a change that touches only anonymous dots without naming a person.

#### Scenario: The pointer is hidden
- **WHEN** Ada pulls a dot from an anonymous pool while Bob watches
- **THEN** Bob does not see Ada's pointer until a moment after the dot is placed

#### Scenario: No selection outline
- **WHEN** Ada selects an anonymous dot
- **THEN** Bob sees no outline with Ada's name around it

#### Scenario: History without a name
- **WHEN** Ada places an anonymous dot and Bob opens the time machine at that step
- **THEN** the step names nobody

### Requirement: Checking pools and dots
The server SHALL accept a pool only with a box and one to six distinct shape colours, and a dot only with a box, a shape colour and an optional name of at most 80 characters, and SHALL drop any other fields.

#### Scenario: A pool without colours
- **WHEN** a browser sends a pool with no colours
- **THEN** the server refuses it
