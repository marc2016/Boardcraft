## ADDED Requirements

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
