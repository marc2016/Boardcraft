# board-timer Specification

## Purpose

Defines the countdown for a whole board that the person running a workshop starts for everybody: how it is started and controlled, who may control it, how everybody sees the same remaining time, and how its end is signalled.

## Requirements

### Requirement: Starting a board timer
An editor or the owner SHALL be able to start a countdown for the whole board with a preset of 1, 3, 5 or 10 minutes or with a chosen time from 5 seconds to 3 hours. A board SHALL have at most one timer at a time.

#### Scenario: Start with a preset
- **WHEN** an editor chooses "Timer" in the board menu and then "5 min"
- **THEN** a timer counting down from 5:00 appears for everybody who has the board open

#### Scenario: Start with a chosen time
- **WHEN** an editor enters 2 minutes 30 seconds and starts the timer
- **THEN** the timer counts down from 2:30 for everybody

#### Scenario: Time out of range
- **WHEN** a start with 0 seconds or with more than 3 hours reaches the server
- **THEN** the server refuses it and no timer starts

#### Scenario: Two people start at the same moment
- **WHEN** two editors start a timer at the same moment
- **THEN** the timer of the start that reached the server first runs for both, and the other person is told that a timer is already running

### Requirement: Controlling the board timer
While a timer exists, an editor or the owner SHALL be able to pause and resume it, add one minute and stop it. Adding a minute to an ended timer SHALL make it run again for one minute. Stopping SHALL remove the timer for everybody.

#### Scenario: Pause and resume
- **WHEN** an editor pauses the timer at 3:12 and resumes it a minute later
- **THEN** everybody sees 3:12 standing still during that minute, and the countdown goes on from 3:12

#### Scenario: Add a minute
- **WHEN** an editor activates "+1 min" while the timer shows 0:40
- **THEN** everybody sees 1:40

#### Scenario: Add a minute after the end
- **WHEN** an editor activates "+1 min" on an ended timer
- **THEN** the timer runs again from 1:00 for everybody

#### Scenario: Stop
- **WHEN** an editor stops the timer
- **THEN** the timer disappears for everybody and a new one can be started

#### Scenario: Command for a timer that is gone
- **WHEN** a person pauses a timer that somebody else stopped or replaced at the same moment
- **THEN** the command has no effect on the current timer and the person sees the current state

### Requirement: Viewers see the timer without controlling it
Viewers SHALL see the board timer and its end, including the sound, and SHALL NOT be able to start, pause, resume, change or stop it.

#### Scenario: Viewer's island
- **WHEN** a viewer has a board open while a timer runs
- **THEN** the viewer sees the remaining time and who started it, and no controls

#### Scenario: Viewer's command refused
- **WHEN** the connection of a viewer sends a timer command
- **THEN** the server refuses it and the timer stays as it was

### Requirement: Same remaining time for everybody
The server SHALL keep the timer's state and, for a running timer, the moment it ends, measured by the server's clock. Every browser SHALL show the remaining time from that moment and the server's clock, not from its own clock, so that everybody sees the same time within one second.

#### Scenario: Wrong clock on a computer
- **WHEN** a person's computer clock is two minutes ahead and a timer with 4:00 left is running
- **THEN** that person sees 4:00 like everybody else

#### Scenario: Reload
- **WHEN** a person reloads the board while a timer runs
- **THEN** the person sees the same remaining time as before, less the time the reload took

#### Scenario: Joining later
- **WHEN** a person opens the board while a paused timer shows 1:05
- **THEN** the person sees the paused timer at 1:05 and who started it

#### Scenario: Background tab
- **WHEN** a person's tab was in the background for three minutes while a timer ran
- **THEN** the tab shows the right remaining time as soon as it is in front again

#### Scenario: Nobody on the board
- **WHEN** everybody closes the board while a timer runs and somebody opens it again later
- **THEN** the timer shows the time it has left by then, or its end if the time is up

### Requirement: The end of the board timer
When a timer runs out, everybody who has the board open SHALL see "Time's up" on the timer and hear a short, gentle sound. The ended timer SHALL stay until it is stopped or replaced, and the server SHALL remove it one hour after its end.

#### Scenario: Time runs out
- **WHEN** a running timer reaches 0:00
- **THEN** everybody on the board sees "Time's up" and hears the sound once

#### Scenario: End in a background tab
- **WHEN** a timer runs out while a person's tab is in the background
- **THEN** the sound plays at the end, and the tab shows "Time's up" when it is in front again

#### Scenario: Joining after the end
- **WHEN** a person opens the board ten minutes after the timer ran out
- **THEN** the person sees "Time's up" without hearing the sound

#### Scenario: Ended timer forgotten
- **WHEN** an ended timer has neither been stopped nor replaced for an hour
- **THEN** it is gone for everybody

### Requirement: Muting the end sound
Each person SHALL be able to mute the end sound for themselves on the timer island. The choice SHALL be kept in that browser for every board and SHALL not affect anybody else.

#### Scenario: Muted
- **WHEN** a person mutes the sound and a timer runs out
- **THEN** that person sees "Time's up" without a sound, and the others hear it

#### Scenario: Kept
- **WHEN** a person who muted the sound opens another board with a timer
- **THEN** the sound is still muted for them

### Requirement: The end signal respects reduced motion
The visible end signal SHALL use the same red end colour as timer elements. It SHALL draw attention by animation only for people who have not asked for reduced motion; for the others it SHALL be a change of colour and words without movement.

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion sees a timer run out
- **THEN** the timer turns to its end colour and shows "Time's up" without pulsing or moving

#### Scenario: Same colour as timer elements
- **WHEN** the board timer and a countdown element run out at the same time
- **THEN** both show "Time's up" in the same red

### Requirement: The board timer is not board content
The board timer SHALL not be an element: it SHALL not be part of any person's undo history, of the exported image or of the board's preview, and SHALL not count as editing the board.

#### Scenario: Undo after starting
- **WHEN** an editor starts a timer and activates "Undo"
- **THEN** the timer keeps running and the editor's last change to an element is undone instead

#### Scenario: Export while a timer runs
- **WHEN** a member exports the board as an image while a timer runs
- **THEN** the image shows the elements only

#### Scenario: Last worked on
- **WHEN** an editor only starts and stops a timer on a board
- **THEN** the board's "last worked on" in the overview does not change
