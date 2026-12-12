# Spec Delta

## MODIFIED Requirements

### Requirement: Board screen on narrow screens
On a narrow screen the islands SHALL stay inside the window and leave the canvas usable.

#### Scenario: Phone
- **WHEN** a board is opened on a phone-sized screen
- **THEN** no island reaches beyond the window and none covers another

#### Scenario: Flyout on a phone
- **WHEN** a tool with a flyout is chosen on a phone-sized screen
- **THEN** the flyout covers no island

#### Scenario: Lost connection on a phone
- **WHEN** the connection is lost on a phone-sized screen
- **THEN** a sign with the name "Reconnecting…" takes the place of the words and covers no island

#### Scenario: Phone in landscape
- **WHEN** a board is opened on a phone held in landscape, with a window less than 440 px high
- **THEN** no island reaches beyond the window, none covers another, and the toolbar with its flyout fits the height

#### Scenario: Turning the device
- **WHEN** a user turns a phone or tablet from portrait to landscape while a board is open
- **THEN** the islands take their places for the new size and the point at the centre of the view stays at the centre

#### Scenario: On-screen keyboard open
- **WHEN** the on-screen keyboard is open while text on the board is edited
- **THEN** no island lies behind the keyboard and none covers the edited element

### Requirement: Bar at the selection
While elements are selected and not being moved, a small bar next to the selection SHALL offer colour, duplicate, bring to front, send to back and delete. Where it applies to what is selected it SHALL also offer the arrowhead of a line, the form of a line (straight or elbow) and the size of a text; the fill and the opacity of shapes are chosen in their palette under colour. The bar SHALL not cover the markers of the docking points of the selection.

#### Scenario: Bar appears
- **WHEN** an editor selects an element
- **THEN** the bar appears next to it and stays inside the window

#### Scenario: Form of a line
- **WHEN** an editor selects an arrow
- **THEN** the bar offers "Straight" and "Elbow" with the arrow's form marked as chosen, and both can be reached with the keyboard and have a name

#### Scenario: Bar keeps clear of the markers
- **WHEN** an editor selects a single shape and the bar lies above it
- **THEN** the top marker of the shape stays visible and can be dragged

#### Scenario: No separate fill button
- **WHEN** an editor selects a shape
- **THEN** the bar offers no separate button for filling it; fill and opacity are in the palette under "Colour"

## ADDED Requirements

### Requirement: Touch actions in the bar at the selection
On a device whose main pointer is coarse, the bar at the selection SHALL also offer "Select several" as a switch that shows whether it is on, and "Edit text" when exactly one sticky note, shape or text is selected.

#### Scenario: Edit text on a phone
- **WHEN** an editor selects a single sticky note on a phone and activates "Edit text"
- **THEN** the note's text is being edited and the on-screen keyboard opens

#### Scenario: Switch state
- **WHEN** an editor turns on "Select several"
- **THEN** the switch is shown as on and is announced as pressed

#### Scenario: Desktop
- **WHEN** an editor selects a note with a mouse on a desktop
- **THEN** the bar offers neither "Select several" nor "Edit text"
