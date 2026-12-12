# Spec Delta

## MODIFIED Requirements

### Requirement: Live connection for members only
The server SHALL offer one live connection per board that only signed-in members of that board can open, and only from the instance's own address. What a connection may send SHALL follow the member's role: viewers receive everything and change nothing except their own reactions to sticky notes.

#### Scenario: Member connects
- **WHEN** a member opens the connection of a board
- **THEN** the server sends the board's elements with their reactions and the names behind them, its name and background, the member's role and who else is present

#### Scenario: Not a member
- **WHEN** a signed-in user opens the connection of a board they are not a member of, of a board in the trash or of a board that does not exist
- **THEN** the connection is refused as "not found", the same in all cases

#### Scenario: Not signed in
- **WHEN** a request without a session opens the connection
- **THEN** it is refused as "not signed in"

#### Scenario: Other origin
- **WHEN** a page from another address opens the connection with a member's cookies
- **THEN** the connection is refused

#### Scenario: Viewer tries to change
- **WHEN** the connection of a viewer sends a change to an element
- **THEN** the server refuses it, stores nothing and sends nothing to the others

#### Scenario: Viewer reacts
- **WHEN** the connection of a viewer sends a reaction to a sticky note
- **THEN** the server stores it and sends it to everybody on the board

### Requirement: Changes reach everybody on the board
A change that the server accepted SHALL be sent to every connection of that board, and everybody SHALL end with the same elements and the same reactions.

#### Scenario: Seeing each other's changes
- **WHEN** two people have a board open and one adds, moves or deletes an element
- **THEN** the other sees it without reloading

#### Scenario: Seeing each other's reactions
- **WHEN** two people have a board open and one reacts to a note or takes a reaction back
- **THEN** the other sees the chip change without reloading

#### Scenario: Reacting at the same moment
- **WHEN** two people give the same note 👍 at the same moment
- **THEN** both end with "👍 2"; neither reaction is lost

#### Scenario: Same element, same moment
- **WHEN** two people change the same element at the same moment
- **THEN** both end with the state of the change that reached the server last

#### Scenario: Own gesture is not disturbed
- **WHEN** a person is dragging an element and another person's change to it arrives
- **THEN** the element stays under the first person's pointer, and their change counts when they finish
