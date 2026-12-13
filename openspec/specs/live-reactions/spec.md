# live-reactions Specification

## Purpose

Lets everybody on a board send quick emoji reactions that rise on every screen for a moment, like in a video call, without anything being stored.

## Requirements

### Requirement: Sending a live reaction
Every member of a board, whatever their role, SHALL be able to send a live reaction from a "React" button next to the people on the board, choosing one of six emoji: 👍 ❤️ 👏 😂 😮 🎉. A live reaction SHALL belong to no element and SHALL NOT be stored, kept in the board's history or undone.

#### Scenario: Sending
- **WHEN** a member opens "React" and chooses 👏
- **THEN** 👏 rises on their own screen and on the screen of everybody else who has the board open, with the member's name

#### Scenario: Viewer sends
- **WHEN** a viewer opens "React" and chooses ❤️
- **THEN** the others see ❤️ rise with the viewer's name

#### Scenario: Nothing stays
- **WHEN** somebody opens the board after reactions were sent
- **THEN** they see none of them, and the board's history and undo hold none

### Requirement: Showing live reactions
A live reaction SHALL rise through the middle of the screen, starting a little below the centre, with the sender's name under it, one's own as "You", and SHALL fade out after about three seconds. Reactions arriving together SHALL take different lanes, filled from the middle outwards, and at most twelve SHALL be shown at once, the oldest leaving first. They SHALL NOT take pointer events. When the person prefers reduced motion, a reaction SHALL fade in and out without rising.

#### Scenario: In the middle
- **WHEN** a person sends 👍 while nobody else's reaction is shown
- **THEN** 👍 rises in the middle of the screen, on their screen and on everybody else's

#### Scenario: Several at once
- **WHEN** three people send reactions within a second
- **THEN** all three are shown side by side around the middle rather than on top of each other

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion receives 🎉
- **THEN** 🎉 appears and fades out where it is, without rising

### Requirement: Limit on live reactions
The server SHALL accept only the six emoji of the set and at most ten live reactions per connection within ten seconds, and SHALL drop any other without passing it on.

#### Scenario: Too many
- **WHEN** a person sends fifteen reactions within ten seconds
- **THEN** the others receive the first ten only

#### Scenario: Other emoji
- **WHEN** a browser sends a live reaction with an emoji outside the set
- **THEN** nobody receives it
