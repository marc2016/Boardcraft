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
