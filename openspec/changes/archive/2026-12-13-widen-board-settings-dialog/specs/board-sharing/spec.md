## ADDED Requirements

### Requirement: Width of the board settings dialog
The board settings dialog SHALL be up to 48rem wide, so that members, roles and links have room on a wide screen. On a narrower screen it SHALL take the width of the screen less a margin of 1rem on each side.

#### Scenario: Wide screen
- **WHEN** the dialog is opened in a window 1440 pixels wide
- **THEN** it is 48rem wide and in the middle of the window

#### Scenario: Phone
- **WHEN** the dialog is opened on a phone
- **THEN** it takes the width of the screen less 1rem on each side
