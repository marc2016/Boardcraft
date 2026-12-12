## ADDED Requirements

### Requirement: Videos played for everybody reach everybody on the board
A start, pause or jump of a video played for everybody that the server accepted SHALL be sent to every connection of that board with the position and the server's time. Joining a board SHALL bring the playing state of all its videos. The server SHALL refuse such commands from viewers, for videos not played for everybody and for elements that are no videos on that board.

#### Scenario: Seeing each other's commands
- **WHEN** two people have a board open and one pauses a video played for everybody
- **THEN** it pauses for the other at the same position without reloading

#### Scenario: Catching up after reconnecting
- **WHEN** a video was started for everybody while a person was disconnected
- **THEN** the person's player starts at the current position after reconnecting

#### Scenario: Command for something that is no video
- **WHEN** a connection sends a video command for a sticky note or for an element of another board
- **THEN** the server refuses it and nothing changes

#### Scenario: Viewer sends a command
- **WHEN** a viewer's connection sends a video command
- **THEN** the server refuses it and nothing changes

#### Scenario: Command while disconnected
- **WHEN** an editor presses play on a video played for everybody while the board is reconnecting
- **THEN** the command is not sent later, and the editor is told that videos can be controlled again once the board is connected
