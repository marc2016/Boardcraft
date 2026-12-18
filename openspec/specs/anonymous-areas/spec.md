# anonymous-areas Specification

## Purpose

Anonymous areas on a board: frames in which the pointers and selections of whoever works there are hidden from the others.

## Requirements

### Requirement: Drawing an anonymous area
An editor SHALL be able to draw an anonymous area with the tool "Anonymous area" (key O) by dragging a frame on the board; a click SHALL place an area of the default size. An area SHALL be at least 400 by 300. A new area SHALL have a blank name and be selected, and the tool SHALL go back to selecting. Viewers SHALL NOT have the tool.

#### Scenario: Dragging a frame
- **WHEN** an editor chooses Anonymous area and drags from one point to another 600 by 400 away
- **THEN** an anonymous area of 600 by 400 lies there, selected

#### Scenario: Clicking
- **WHEN** an editor chooses Anonymous area and clicks on the board
- **THEN** an anonymous area of the default size lies there

### Requirement: Look of an anonymous area
An anonymous area SHALL look like a room, with a dashed frame and an incognito mark before its name. A blank name SHALL show as "Anonymous area". Screen readers SHALL call it an anonymous area with its colour and name.

#### Scenario: A blank name
- **WHEN** an area has a blank name
- **THEN** it shows the incognito mark and "Anonymous area"

### Requirement: Pointers inside are hidden
While a person's pointer is inside an anonymous area, the others SHALL NOT see it. The person's app SHALL stop sending the pointer when it enters an area and send it again with the first move outside. An app SHALL NOT draw another person's pointer whose last position lies inside an anonymous area.

#### Scenario: Moving into an area
- **WHEN** Anna moves her pointer from outside into an anonymous area
- **THEN** Ben stops seeing Anna's pointer

#### Scenario: Moving out again
- **WHEN** Anna moves her pointer out of the area
- **THEN** Ben sees Anna's pointer again where it is

### Requirement: Selections inside are hidden
The selection a person shares with the others SHALL leave out elements whose middle lies in an anonymous area. When an element of the selection is moved into an area, the others SHALL stop seeing it as selected by that person.

#### Scenario: Selecting a note in an area
- **WHEN** Anna selects a note that lies in an anonymous area
- **THEN** Ben sees no selection outline of Anna around it

### Requirement: Anonymous areas and breakouts
An anonymous area SHALL be moved, take its contents along, be resized, renamed, recoloured, copied, deleted and locked like a room. The breakout SHALL NOT count anonymous areas as rooms. The server SHALL keep the flag `anonymous` of a room.

#### Scenario: Starting a breakout
- **WHEN** a board holds two rooms and an anonymous area and the facilitator opens Breakout rooms
- **THEN** the dialog offers the two rooms only
