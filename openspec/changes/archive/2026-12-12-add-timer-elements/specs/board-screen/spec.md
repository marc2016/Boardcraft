# Spec Delta

## MODIFIED Requirements

### Requirement: Toolbar
One floating toolbar SHALL offer the tools select, move the view, sticky note, shape, text, pen, arrow, icon and timer, each with an icon, a name and a key. It lies at the bottom centre, and the user SHALL be able to drag it to another edge of the window, where it snaps into place; the choice is kept on the device. Viewers get select and move the view only.

#### Scenario: Choosing a tool
- **WHEN** a user activates a tool or presses its key
- **THEN** it is marked as chosen and the pointer on the board acts accordingly

#### Scenario: Icon tool
- **WHEN** an editor presses `I`
- **THEN** the tool "Icon" is marked as chosen and its picker opens

#### Scenario: Timer tool
- **WHEN** an editor presses `C`
- **THEN** the tool "Timer" is marked as chosen, and the next click on the board places a timer

#### Scenario: Moving the toolbar
- **WHEN** a user drags the toolbar towards the left edge and lets go
- **THEN** it snaps to the left edge, upright, and is there again after reloading

#### Scenario: After placing an element
- **WHEN** a sticky note, a shape, a text, an arrow, an icon or a timer has been placed
- **THEN** the select tool is chosen again; the pen stays chosen

## ADDED Requirements

### Requirement: Timer settings in the bar at the selection
While one timer is selected, the bar at the selection SHALL offer "Timer settings", a popover with a field for the label, the choice of "Countdown" or "Stopwatch" and, for a countdown, fields for minutes and seconds. Double-clicking a timer or pressing Enter while it is selected SHALL open the same popover; its changes take effect on "Save". The colour SHALL be chosen in the bar like that of a shape, from the 15 colours of shapes. Viewers get no popover.

#### Scenario: Opening the settings
- **WHEN** an editor double-clicks a timer
- **THEN** the popover opens with the focus in the label field, and saving or cancelling closes it

#### Scenario: Set time out of range
- **WHEN** an editor enters 0 minutes 0 seconds or more than 3 hours as the set time
- **THEN** the popover says what range is allowed and does not change the timer

#### Scenario: Several elements selected
- **WHEN** an editor selects a timer and a sticky note
- **THEN** the bar offers no "Timer settings"

### Requirement: Controls on a timer
Each timer SHALL carry its controls on the board, lying on the element and moving and zooming with it: for editors and the owner start or pause or resume, reset and, for a countdown, "+1 min"; for everybody the button that mutes the timer sound. The controls SHALL be buttons that can be reached with the keyboard, with names that include the timer's label. Where a timer is too small on the screen for them, they SHALL be left out until it is zoomed in.

#### Scenario: Controls of a running countdown
- **WHEN** an editor looks at a running countdown labelled "Group A"
- **THEN** it offers "Pause", "Reset", "+1 min" and the sound button, and "Pause" is named "Pause Group A" for screen readers

#### Scenario: Controls while moving
- **WHEN** an editor drags a timer
- **THEN** its controls move with it

#### Scenario: Viewer's controls
- **WHEN** a viewer looks at a timer
- **THEN** it offers only the sound button
