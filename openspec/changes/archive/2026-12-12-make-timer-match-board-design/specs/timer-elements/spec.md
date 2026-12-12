## MODIFIED Requirements

### Requirement: What a timer shows
A timer SHALL show its label at the top and below it, large and in figures of equal width, the time: the set time of a countdown that was not started, the time left of a started countdown, or the time elapsed of a stopwatch, as `m:ss`, from an hour as `h:mm:ss`. A paused timer SHALL be marked as paused. Its text SHALL be dark.

#### Scenario: Countdown not started
- **WHEN** a countdown set to 10 minutes with the label "Group A" lies on the board
- **THEN** it shows "Group A" and "10:00"

#### Scenario: Stopwatch not started
- **WHEN** a stopwatch that was never started lies on the board
- **THEN** it shows "0:00"

#### Scenario: Screen readers
- **WHEN** a person who uses a screen reader reaches a timer
- **THEN** its name says the label, the mode and the time, such as "Group A, countdown, 4 minutes 5 seconds left", and the running seconds are not announced

### Requirement: The end of a countdown element
When a countdown element reaches its end, it SHALL show `0:00` and "Time's up" in the end colour, the same red as the end of the board timer, and every browser that has the board open and saw it running SHALL play the end sound once, unless the person muted it. The end SHALL be told by the server, so that it is heard also in a tab in the background. With reduced motion the end signal SHALL not pulse. A stopwatch SHALL have no end.

#### Scenario: Countdown runs out
- **WHEN** a countdown element reaches 0:00
- **THEN** everybody sees "Time's up" on it in the end colour, its edge turns red, and everybody hears the end sound once

#### Scenario: Muted
- **WHEN** a person muted the timer sound and a countdown element runs out
- **THEN** that person sees the end and hears nothing

#### Scenario: Ended timer stays
- **WHEN** a countdown element has ended
- **THEN** it shows "Time's up" until somebody resets, restarts or adds a minute to it

#### Scenario: Joining after the end
- **WHEN** a person opens a board whose countdown element ended before
- **THEN** the person sees "Time's up" on it and hears no sound

## ADDED Requirements

### Requirement: A timer looks like a board object
A timer SHALL be drawn as a raised card like a sticky note: without an outline, with a soft shadow, with rounded corners, filled white or in a pale tint of its colour. Its header SHALL show a timer icon in the timer's accent colour before the label; "Paused" and "Time's up" SHALL be shown as a small chip at the end of the header.

#### Scenario: A timer next to a note
- **WHEN** a white timer lies next to a sticky note
- **THEN** it has no grey outline and casts a shadow like the note

#### Scenario: Paused chip
- **WHEN** a timer is paused
- **THEN** its header shows a "Paused" chip and its time is faded

### Requirement: Progress of a countdown
A started countdown element SHALL show a slim bar whose filled part is the share of its time that is left: in its accent colour while it runs, grey while it is paused, and full in the end colour once it has ended. A countdown that was not started and a stopwatch SHALL show no bar, nor shall pictures of the board.

#### Scenario: Half the time left
- **WHEN** a countdown set to 4:00 runs at 2:00
- **THEN** about half of its bar is filled in its accent colour

#### Scenario: Stopwatch
- **WHEN** a stopwatch runs
- **THEN** it shows no bar

### Requirement: Buttons on a timer match the islands
The buttons on a timer SHALL look like the buttons of the islands: of one height, without their own outline, quiet until pointed at, and the button that starts or resumes the timer filled in the primary colour.

#### Scenario: Set countdown
- **WHEN** an editor looks at a countdown that was not started
- **THEN** its start button is filled in the primary colour and its sound button is a quiet icon button of the same height
