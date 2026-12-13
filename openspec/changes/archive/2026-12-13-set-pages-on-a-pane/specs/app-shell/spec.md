## ADDED Requirements

### Requirement: Page content lies on a pane
The content area beside the sidebar SHALL be one pane with the same surface as the sidebar: its background (opaque, or frosted with the glass look), border, rounding and shadow. The pane SHALL reach at least to the bottom of the window and grow with longer pages. The grid of the background SHALL stay visible around the sidebar and the pane. Tiles, cards and lists of a page SHALL lie on the pane. The board screen and the pages before sign-in SHALL be shown without the pane.

#### Scenario: Overview on a pane
- **WHEN** a signed-in user opens the board overview on a wide screen
- **THEN** the title, the buttons and the tiles lie on one pane beside the sidebar, and the grid shows only around them

#### Scenario: Short page
- **WHEN** a user opens a page whose content is shorter than the window, such as an empty trash
- **THEN** the pane still reaches down to the bottom edge of the sidebar

#### Scenario: Narrow screen
- **WHEN** a user opens the overview on a phone
- **THEN** the pane lies below the navigation bar and fills the width

#### Scenario: Board screen without a pane
- **WHEN** a user opens a board
- **THEN** the board fills the window and no pane is shown
