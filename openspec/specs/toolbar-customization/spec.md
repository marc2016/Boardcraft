# toolbar-customization Specification

## Purpose

TBD - created by archiving change customize-toolbar. Update Purpose after archive.

## Requirements

### Requirement: Choosing the buttons of the toolbar

Each person who can edit SHALL be able to choose which buttons of the board's toolbar
are shown and in which order. Buttons that are not shown SHALL be in the menu
"More tools" and SHALL keep their keyboard shortcuts. The select tool SHALL always be
shown. Without a choice the toolbar SHALL be as by default.

#### Scenario: Hiding a tool

- **WHEN** a person hides the sticky note tool
- **THEN** the toolbar has no sticky note button, the menu "More tools" lists it, and N still chooses it

#### Scenario: Changing the order

- **WHEN** a person moves the pen above the shape tool
- **THEN** the toolbar shows the pen before the shape tool on every board

#### Scenario: Viewers

- **WHEN** a viewer opens a board
- **THEN** the toolbar shows select and hand as before, whatever the person chose

### Requirement: Where the toolbar is customized

The menu "More tools" SHALL offer "Customize toolbar…", and the settings page SHALL
have a section "Toolbar"; both SHALL list every button with a switch for showing it and
buttons for moving it up and down, and SHALL offer "Reset to default". Each change SHALL
be announced.

#### Scenario: Reset

- **WHEN** a person who customized the toolbar chooses "Reset to default"
- **THEN** the toolbar is as by default again

### Requirement: The choice follows the person

The choice SHALL be saved with the account and apply on every device. Buttons added to
Boardcraft later SHALL be shown, next to the button they follow by default. Where there
is little room, buttons that do not fit SHALL go into "More tools" in the person's order.

#### Scenario: Another device

- **WHEN** a person who hid the timer signs in on another device
- **THEN** the toolbar there has no timer button either

### Requirement: Folding the toolbar in two

The toolbar SHALL have a toggle button that puts its buttons into two rows when it lies
at the top or bottom edge, or into two columns when it lies at the left or right edge,
and back into one. The buttons SHALL keep the person's order, in pairs across the bar.
The choice SHALL be remembered on the device. Where there is little room, the toolbar
SHALL hold twice as many buttons in two rows before the rest go into "More tools".

#### Scenario: Two rows at the bottom

- **WHEN** a person with the toolbar at the bottom presses "Two rows"
- **THEN** the toolbar shows its buttons in two rows, the button is shown as pressed, and the toolbar is about half as wide

#### Scenario: Two columns at a side

- **WHEN** the toolbar in two rows is moved to the left edge
- **THEN** it shows its buttons in two columns, and the button is named "Two columns"

#### Scenario: Remembered

- **WHEN** a person who chose two rows opens another board on the same device
- **THEN** the toolbar is in two rows there too

#### Scenario: Back to one row

- **WHEN** the person presses the button again
- **THEN** the toolbar is in one row again

#### Scenario: Viewers

- **WHEN** a viewer opens a board
- **THEN** the toolbar has no button for two rows and stays in one row

### Requirement: Fitting the toolbar to the window

Where the toolbar in one row or column would run past the edge of the window, it SHALL
fold in two on its own, without changing the person's choice on the device. Where two rows
or columns do not fit either, it SHALL show as many buttons as fit and put the rest into
"More tools". With room enough again, it SHALL go back to what the person chose.

#### Scenario: Folded on its own where one row does not fit

- **WHEN** the toolbar in one row would run past the edge of the window
- **THEN** it shows its buttons in two rows, and the button "Two rows" is shown as pressed, cannot be pressed, and says that one row does not fit

#### Scenario: Back to the person's choice with room enough

- **WHEN** the window grows until one row fits again
- **THEN** the toolbar is in one row again and the button "Two rows" can be pressed again

#### Scenario: Not even two columns fit

- **WHEN** the toolbar at the side of a low window does not fit in two columns either
- **THEN** it stays inside the window, shows as many buttons as fit, and the rest are in "More tools"
