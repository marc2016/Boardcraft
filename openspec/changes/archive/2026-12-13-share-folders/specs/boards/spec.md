## MODIFIED Requirements

### Requirement: Folders
A user SHALL be able to create, rename, move and delete folders and to move boards into and out of them. Folders are personal: only their maker sees them, unless the maker shares one (see folder-sharing), and where one member files a board does not affect the others. A folder SHALL lie at the top level or inside another folder of the same user, at most eight levels deep, never inside itself. A place SHALL show its folders as tiles before its boards, and a folder the path above it.

#### Scenario: Creating a folder
- **WHEN** a user creates a folder named "Clients"
- **THEN** it appears as a tile in "All boards"

#### Scenario: Creating a folder inside a folder
- **WHEN** a user opens "Clients" and creates a folder named "Acme"
- **THEN** "Acme" appears as a tile inside "Clients" and not in "All boards"
- **AND** the tile of "Clients" counts one folder

#### Scenario: Path of a folder
- **WHEN** a user opens "Acme" inside "Clients"
- **THEN** the path above the heading reads "All boards", "Clients", and each entry opens that place

#### Scenario: Moving a board into a folder
- **WHEN** a user moves a board into the folder "Clients"
- **THEN** the board is shown inside the folder and no longer at the top level
- **AND** the folder's tile shows how many boards it holds

#### Scenario: Moving a folder
- **WHEN** a user moves "Acme" to the top level from its menu
- **THEN** "Acme" with all it holds is shown in "All boards" and no longer inside "Clients"

#### Scenario: Not into itself
- **WHEN** a user moves "Clients" into "Acme", which lies inside "Clients"
- **THEN** the request is refused and nothing changes

#### Scenario: Too deep
- **WHEN** a user creates a folder inside a folder that lies eight levels deep
- **THEN** the request is refused

#### Scenario: Filing is personal
- **WHEN** one member moves a shared board into one of their folders
- **THEN** the board stays where it was for every other member

#### Scenario: Moving back
- **WHEN** a user moves a board out of its folder
- **THEN** the board is shown at the top level again

#### Scenario: Deleting a folder keeps its boards
- **WHEN** a user deletes a folder that holds boards and folders
- **THEN** the folder is gone and its boards and folders are shown one level up, at the top level if it lay there

#### Scenario: Folder of another person
- **WHEN** a user tries to rename, move, delete, create a folder in or file a board into a folder of another person, shared with them or not
- **THEN** the request is refused

### Requirement: Board menu
Every board tile SHALL have a menu, opened by a button with three dots, with the entries "Rename" (for owner and editors), "Duplicate" (for owner and editors), "Move to folder", "Settings", for the owner "Publish as template", or "Update template" when the board is already the source of a template the owner published, and, for the owner, "Delete", or for other members "Leave board". The menu SHALL be usable with the keyboard.

#### Scenario: Menu of the owner
- **WHEN** the owner opens the menu of a board
- **THEN** it offers "Rename", "Duplicate", "Move to folder", "Settings", "Publish as template" and "Delete"

#### Scenario: Menu of the owner of a published board
- **WHEN** the owner opens the menu of a board they published as a template
- **THEN** it offers "Update template" instead of "Publish as template"

#### Scenario: Menu of an editor
- **WHEN** an editor opens the menu of a board
- **THEN** it offers "Rename", "Duplicate", "Move to folder", "Settings" and "Leave board", and neither "Publish as template" nor "Delete"

#### Scenario: Menu of a viewer
- **WHEN** a viewer opens the menu of a board
- **THEN** it offers "Move to folder", "Settings" and "Leave board", and neither "Rename", "Duplicate" nor "Delete"

#### Scenario: Keyboard
- **WHEN** a user moves to the menu button with the keyboard and opens it
- **THEN** the entries can be reached and activated with the keyboard

#### Scenario: Menu of a member through a folder
- **WHEN** a viewer through a shared folder opens the menu of a board
- **THEN** it offers "Settings" only
