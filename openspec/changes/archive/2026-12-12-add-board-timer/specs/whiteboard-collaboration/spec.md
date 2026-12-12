# Spec Delta

## MODIFIED Requirements

### Requirement: Live connection for members only
The server SHALL offer one live connection per board that only signed-in members of that board can open, and only from the instance's own address. What a connection may send SHALL follow the member's role: viewers receive everything and change nothing except their own reactions to sticky notes.

#### Scenario: Member connects
- **WHEN** a member opens the connection of a board
- **THEN** the server sends the board's elements with their reactions and the names behind them, its name and background, its timer if it has one, the server's time, the member's role and who else is present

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

#### Scenario: Viewer controls the timer
- **WHEN** the connection of a viewer sends a command for the board's timer
- **THEN** the server refuses it, stores nothing and sends nothing to the others

## ADDED Requirements

### Requirement: The board timer reaches everybody on the board
A change of the board timer that the server accepted SHALL be sent to every connection of that board together with the server's time, and the server SHALL tell everybody when a running timer reaches its end, also when no browser has the board in front.

#### Scenario: Seeing each other's timer
- **WHEN** two people have a board open and one starts, pauses or stops the timer
- **THEN** the other sees it without reloading

#### Scenario: End told by the server
- **WHEN** a running timer reaches its end
- **THEN** the server tells every connection of the board that the time is up

#### Scenario: Catching up on the timer
- **WHEN** the timer was started or stopped while a person was disconnected
- **THEN** the person sees the current timer, or none, after reconnecting
