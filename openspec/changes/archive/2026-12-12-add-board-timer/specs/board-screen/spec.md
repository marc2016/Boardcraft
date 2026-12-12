# Spec Delta

## MODIFIED Requirements

### Requirement: Board island
The island at the top left SHALL show the logo as the way back to the overview, and the board's name with a menu: rename, background, timer, export as image, board settings. For editors it SHALL also show the "Snapping" button. What needs a role SHALL only be offered to that role.

#### Scenario: Back to the overview
- **WHEN** a user activates the logo
- **THEN** the overview is shown

#### Scenario: Menu of the board
- **WHEN** an editor opens the menu at the board's name
- **THEN** it offers "Rename", the background, "Timer", "Export as image" and "Board settings"; a viewer is offered the export and the board settings

#### Scenario: Snapping button beside the name
- **WHEN** an editor opens a board with a long name on a phone-sized screen
- **THEN** the "Snapping" button stays fully visible beside the name, the name is shortened, and the island covers no other island

## ADDED Requirements

### Requirement: Timer island
While the board has a timer, an island at the top right, below the people island, SHALL show its remaining time as minutes and seconds, whether it runs, is paused or has ended, who started it, and the button that mutes the end sound. For editors and the owner it SHALL also offer pause or resume, "+1 min" and "Stop". Without a timer the island SHALL not be shown.

#### Scenario: Running timer
- **WHEN** an editor has a board open while a timer started by Anna runs
- **THEN** the island shows the remaining time, "Anna", "Pause", "+1 min", "Stop" and the sound button

#### Scenario: Paused timer
- **WHEN** the timer is paused
- **THEN** the island marks the time as paused and offers "Resume" instead of "Pause"

#### Scenario: Screen readers
- **WHEN** a person who uses a screen reader is on a board whose timer runs out
- **THEN** "Time's up" is announced once, and the running seconds are not announced

#### Scenario: Timer and an error message
- **WHEN** a timer is shown and the board shows an error message at the top
- **THEN** the message lies below the timer island and neither covers the other

#### Scenario: Timer on a phone
- **WHEN** a board with a timer is opened on a phone-sized screen
- **THEN** the timer island lies below the islands at the top, stays inside the window and covers no other island

### Requirement: Starting a timer from the board menu
"Timer" in the board menu SHALL open a small dialog with the presets 1, 3, 5 and 10 minutes and a field for minutes and seconds. Choosing a preset or confirming the field SHALL start the timer and close the dialog. While a timer exists, "Timer" SHALL not be offered.

#### Scenario: Dialog
- **WHEN** an editor chooses "Timer" in the board menu
- **THEN** a dialog offers "1 min", "3 min", "5 min", "10 min" and a field for a chosen time, and the focus returns to the menu button when it closes

#### Scenario: Timer already there
- **WHEN** an editor opens the board menu while a timer runs or has ended
- **THEN** "Timer" is not offered, and the timer is controlled on its island
