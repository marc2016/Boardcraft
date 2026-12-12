# timer-elements Specification

## Purpose

Defines timer elements: countdowns and stopwatches placed on a board like other elements, each with its own label, colour and running state, so that several can run at once and everybody sees the same time.

## Requirements

### Requirement: Timer elements on a board
An editor SHALL be able to place timer elements on a board. A timer SHALL be a box with a label of up to 80 characters, one of the 15 colours of shapes, a mode, countdown or stopwatch, and for a countdown a set time from 5 seconds to 3 hours. It SHALL be selected, moved, resized, duplicated, ordered, deleted, undone and shared with everybody on the board like any other element.

#### Scenario: Placing a timer
- **WHEN** an editor chooses the tool "Timer" and clicks on the board
- **THEN** a countdown timer set to 5:00, without a label, appears centred at that place, is selected, and everybody who has the board open sees it

#### Scenario: Duplicating a running timer
- **WHEN** an editor duplicates a countdown that runs at 3:12
- **THEN** the copy has the same label, colour, mode and set time and shows its set time without running

#### Scenario: Undoing a placed timer
- **WHEN** an editor places a timer and activates "Undo"
- **THEN** the timer is gone for everybody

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

### Requirement: Settings of a timer
An editor or the owner SHALL be able to change a timer's label, mode, set time and colour. Each such change SHALL be an ordinary change of the element that can be undone. Changing the mode or the set time of a started timer SHALL reset it.

#### Scenario: Changing the label
- **WHEN** an editor changes the label of a timer to "Station 2"
- **THEN** everybody sees "Station 2" on it, and "Undo" brings back the old label

#### Scenario: Changing the set time while it runs
- **WHEN** an editor changes the set time of a countdown that runs at 2:10 to 8 minutes
- **THEN** the timer stops and shows 8:00 for everybody

#### Scenario: Changing the colour while it runs
- **WHEN** an editor colours a running timer green
- **THEN** the timer is green and keeps running

### Requirement: Controlling a timer
An editor or the owner SHALL be able to start, pause, resume and reset each timer on the element itself, and add one minute to a countdown. Adding a minute to an ended countdown SHALL make it run again for one minute. Reset SHALL bring the timer back to its set time, or to 0:00 for a stopwatch, without running.

#### Scenario: Start and pause
- **WHEN** an editor starts a countdown set to 5:00 and pauses it at 3:12
- **THEN** everybody sees it count down from 5:00 and then stand still at 3:12, marked as paused

#### Scenario: Add a minute
- **WHEN** an editor activates "+1 min" on a countdown at 0:40
- **THEN** everybody sees 1:40

#### Scenario: Reset
- **WHEN** an editor resets a stopwatch at 12:31
- **THEN** it shows 0:00 for everybody and does not run

#### Scenario: No minute for a stopwatch
- **WHEN** an editor looks at the controls of a stopwatch
- **THEN** there is no "+1 min"

#### Scenario: Command for a run that is over
- **WHEN** a person pauses a timer that somebody else reset or restarted at the same moment
- **THEN** the command has no effect and the person sees the timer as it is now

### Requirement: Several timers run at once
Every timer SHALL run on its own: starting, pausing or resetting one SHALL NOT change any other timer element or the board timer.

#### Scenario: Two stations
- **WHEN** an editor starts the timers "Station 1" and "Station 2" a minute apart
- **THEN** both run, one a minute behind the other, for everybody

#### Scenario: Board timer and timer element
- **WHEN** the board timer runs and an editor starts a timer element
- **THEN** both run and the board timer keeps its time

### Requirement: Viewers see timers without controlling them
Viewers SHALL see every timer element, its time and its end, including the sound, and SHALL NOT be able to start, pause, resume, reset or change it.

#### Scenario: Viewer's timer
- **WHEN** a viewer has a board with a running timer open
- **THEN** the viewer sees the time run and no controls on the timer

#### Scenario: Viewer's command refused
- **WHEN** the connection of a viewer sends a command for a timer element
- **THEN** the server refuses it and the timer stays as it was

### Requirement: Same time on every timer for everybody
The server SHALL keep the running state of every timer element and count it by the server's clock, so that everybody sees the same time, within about a second, also after reloading, joining late or coming back to a board nobody had open.

#### Scenario: Joining late
- **WHEN** a person opens a board on which a countdown was started 2 minutes ago at 5:00
- **THEN** the person sees it at 3:00 and running

#### Scenario: Board left alone
- **WHEN** everybody leaves a board with a running stopwatch and somebody opens it again 10 minutes later
- **THEN** the stopwatch shows 10 minutes more than when they left, and runs

### Requirement: Controlling a timer is no change of the board
Starting, pausing, resuming, resetting and adding a minute SHALL NOT be undo steps and SHALL NOT change when the board was last worked on. Undo and redo of other changes, including of the timer's settings, SHALL leave its running state as it is, unless they change its mode or set time.

#### Scenario: Undo after starting
- **WHEN** an editor moves a timer, starts it and then activates "Undo"
- **THEN** the timer goes back to its old place and keeps running

#### Scenario: Last worked on
- **WHEN** an editor only starts and stops timers on a board
- **THEN** the board's "last worked on" stays as it was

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

### Requirement: Muting the sound of timers
The end sound of timer elements SHALL follow the same per-person mute preference as the board timer. The controls on a timer SHALL offer to switch it, also to viewers.

#### Scenario: Muting on a timer
- **WHEN** a person switches the sound off on a timer element
- **THEN** neither timer elements nor the board timer play a sound for that person, on any board, until it is switched on again

### Requirement: Timers in pictures of the board
The exported image and the preview of the board SHALL show a timer with its label and its set time, a stopwatch with 0:00, in its colour, without controls and without its running state.

#### Scenario: Exporting with a running timer
- **WHEN** an editor exports a board while a countdown set to 10:00 runs at 4:05
- **THEN** the image shows that timer with "10:00"

### Requirement: Timer elements are checked and stored by the server
Besides what it refuses for every element, the server SHALL refuse a timer whose mode is not countdown or stopwatch, whose set time is outside 5 seconds to 3 hours, whose label is longer than 80 characters or whose colour is not one of the 15 colours of shapes. Deleting a timer SHALL remove its running state, so that one brought back by "Undo" is reset.

#### Scenario: Timer survives closing
- **WHEN** a person places a teal countdown "Break" set to 15 minutes, closes the board and opens it again
- **THEN** the timer is a teal countdown "Break" set to 15:00 at the same place

#### Scenario: Set time out of range
- **WHEN** a connection sends a timer set to 4 hours
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Deleted and brought back
- **WHEN** an editor deletes a running timer and activates "Undo"
- **THEN** the timer is back for everybody, showing its set time without running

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

### Requirement: Visible mode choice
The settings of a timer SHALL show the modes Countdown and Stopwatch as visible choices that carry their names and show which one is chosen. Each SHALL be operable by pointer and keyboard.

#### Scenario: Switching the mode
- **WHEN** an editor opens a countdown timer's settings and clicks Stopwatch
- **THEN** Stopwatch is shown as chosen and Countdown as not chosen
