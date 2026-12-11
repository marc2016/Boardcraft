# boards

## MODIFIED Requirements

### Requirement: Overview of boards
The web app SHALL show a signed-in user the boards they are a member of as tiles at the application root. A tile SHALL show a preview of the board on top and below it the name, the owner when that is another person, and when the board was last worked on. The preview is a picture of the board's elements as they were when somebody last worked on it. Boards are ordered by last work, newest first. Activating a tile opens the board.

#### Scenario: Own and shared boards
- **WHEN** a user who owns one board and is a member of another person's board opens the overview
- **THEN** both boards are shown as tiles, and the tile of the other person's board names its owner

#### Scenario: No boards yet
- **WHEN** a user without boards opens the overview
- **THEN** it says that there are no boards yet and offers to create one

#### Scenario: Boards of others stay hidden
- **WHEN** a user opens the overview
- **THEN** no board is shown that the user is not a member of

#### Scenario: Placeholder preview
- **WHEN** a board has no content yet
- **THEN** its tile shows a placeholder in the preview area

#### Scenario: Preview of a board with content
- **WHEN** somebody has drawn on a board and a member opens the overview afterwards
- **THEN** the tile shows a picture of what was drawn

#### Scenario: Preview is for members only
- **WHEN** a user who is not a member asks for the preview of a board
- **THEN** the answer is "not found"

#### Scenario: Opening a board
- **WHEN** a user activates a tile
- **THEN** the page of that board is shown at an address of its own

### Requirement: Page of a board
Every board SHALL have a page at an address of its own that only its members can open. The page SHALL show the board screen with the board's canvas.

#### Scenario: Member opens a board
- **WHEN** a member opens the address of a board
- **THEN** the board screen with the board's elements, its name and a "Share" button is shown

#### Scenario: Not a member
- **WHEN** a signed-in user opens the address of a board they are not a member of, or of a board that does not exist
- **THEN** "Board not found" is shown, the same in both cases

#### Scenario: Address opened directly
- **WHEN** a member opens or reloads the address of a board directly
- **THEN** the board screen is shown
