## ADDED Requirements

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
