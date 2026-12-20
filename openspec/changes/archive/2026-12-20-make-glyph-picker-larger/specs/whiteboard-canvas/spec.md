## ADDED Requirements

### Requirement: Size of the emoji and icon picker

The picker of the tool "Emoji and icons" SHALL be large enough to browse without much
scrolling: on a desktop it SHALL show at least nine cells per row and a list of up to
26 rem in height, as far as the screen allows. The number of cells per row SHALL follow the width the picker has,
so that on a narrow screen the grid fits in the window, and the arrow keys SHALL move
by the row length shown.

#### Scenario: Desktop

- **WHEN** an editor opens the tool "Emoji and icons" on a desktop screen
- **THEN** the picker shows nine cells per row

#### Scenario: Phone

- **WHEN** an editor opens the tool on a phone
- **THEN** the picker fits within the screen width and shows as many whole cells per row as fit

#### Scenario: Moving down with the arrow key

- **WHEN** the picker shows nine cells per row and the editor presses the down arrow in the search
- **THEN** the option nine places further on becomes the active one
