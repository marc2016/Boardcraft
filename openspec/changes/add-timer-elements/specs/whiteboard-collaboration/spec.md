# Spec Delta

## ADDED Requirements

### Requirement: Timer elements reach everybody on the board
A change of the running state of a timer element that the server accepted SHALL be sent to every connection of that board together with the server's time. Joining a board SHALL bring the running state of all its timers. The server SHALL tell everybody when a countdown element reaches its end, and SHALL refuse timer commands from viewers and for elements that are no timers on that board.

#### Scenario: Seeing each other's timers
- **WHEN** two people have a board open and one starts, pauses or resets a timer element
- **THEN** the other sees it without reloading

#### Scenario: End told by the server
- **WHEN** a running countdown element reaches its end
- **THEN** the server tells every connection of the board that its time is up, once

#### Scenario: Catching up on timers
- **WHEN** timers were started or reset while a person was disconnected
- **THEN** the person sees every timer as it is now after reconnecting

#### Scenario: Command for something that is no timer
- **WHEN** a connection sends a timer command for a sticky note or for an element of another board
- **THEN** the server refuses it and nothing changes

#### Scenario: Command while disconnected
- **WHEN** an editor activates "Start" on a timer while the board is reconnecting
- **THEN** the command is not sent later, and the editor is told that timers can be controlled again once the board is connected
