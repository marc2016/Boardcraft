# app-shell

## MODIFIED Requirements

### Requirement: Every page is shown inside the shell
The web app SHALL show every page for signed-in users inside one frame: a sidebar on the left and the page's content beside it. Moving between pages SHALL replace only the content; the sidebar SHALL stay in place. The pages before sign-in are shown without this frame, and so is the board screen, which fills the window and leads back to the overview through its logo.

#### Scenario: Overview inside the shell
- **WHEN** a signed-in user opens the application root
- **THEN** the sidebar is shown on the left and the board overview beside it

#### Scenario: Moving between pages
- **WHEN** a signed-in user follows a navigation entry in the sidebar
- **THEN** the content area shows the chosen page and the sidebar remains, without a full page load

#### Scenario: Unknown address
- **WHEN** a signed-in user opens an address the web app does not know
- **THEN** the shell is shown with a "Page not found" message in the content area and a way back to the board overview

#### Scenario: Board screen
- **WHEN** a signed-in user opens a board
- **THEN** the board fills the window without the sidebar

#### Scenario: Board that cannot be shown
- **WHEN** a signed-in user opens the address of a board that does not exist for them
- **THEN** "Board not found" is shown inside the shell
