# appearance

## MODIFIED Requirements

### Requirement: Drafting-board backdrop
Every page of the web app SHALL show a drafting-board backdrop behind its content: a fine line grid with stronger major lines on a light ground. The board screen is the exception: it shows the background of the board, which is the same grid moving and zooming with the board, or a plain white surface.

#### Scenario: Backdrop behind a page
- **WHEN** a user opens any page of the web app other than a board
- **THEN** the drafting-board grid is visible in the areas not covered by a surface

#### Scenario: Backdrop does not disturb reading
- **WHEN** text is placed directly on the backdrop
- **THEN** the text meets a contrast ratio of at least 4.5:1 against the backdrop including its lines

#### Scenario: Background of a board
- **WHEN** a user opens a board whose background is the grid and moves or zooms the view
- **THEN** the grid moves and zooms with the elements
