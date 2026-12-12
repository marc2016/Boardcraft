# Spec Delta

## ADDED Requirements

### Requirement: Duplicating a board
The owner and editors of a board SHALL be able to duplicate it. Duplicating creates a new board named "Copy of " followed by the original name, shortened so that the name has at most 100 characters. The copy has the original's elements, background and preview picture. The person who duplicates becomes its owner and only member, and the copy is filed in the same folder as that person filed the original. Members, invite links and reactions are not copied. Duplicating counts as creating the copy.

#### Scenario: Editor duplicates
- **WHEN** an editor duplicates the board "Sprint planning"
- **THEN** a board "Copy of Sprint planning" with the same elements and background appears in the editor's overview, owned by the editor
- **AND** no other member of the original sees the copy

#### Scenario: Copy is independent
- **WHEN** somebody changes the copy
- **THEN** the original does not change, and the other way round

#### Scenario: Folder of the original
- **WHEN** a user duplicates a board they filed in the folder "Clients"
- **THEN** the copy is filed in "Clients" as well

#### Scenario: Reactions and members stay behind
- **WHEN** a board with members, invite links and reactions on notes is duplicated
- **THEN** the copy has no members besides the one who duplicated it, no invite links and no reactions

#### Scenario: Viewer cannot duplicate
- **WHEN** a viewer tries to duplicate a board
- **THEN** the request is refused and no copy is created

#### Scenario: Long name
- **WHEN** a board with a name of 100 characters is duplicated
- **THEN** the copy's name starts with "Copy of " and has 100 characters

## MODIFIED Requirements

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

### Requirement: Creating a board
A signed-in user SHALL be able to create a board by giving it a name. The user becomes its owner. A name SHALL have 1 to 100 characters after surrounding whitespace is removed. The dialog for a new board SHALL offer a link to the templates page for starting from a template instead.

#### Scenario: Board is created
- **WHEN** a user creates a board named "Sprint planning"
- **THEN** the board appears in the user's overview with that name and the user as owner

#### Scenario: Created inside a folder
- **WHEN** a user creates a board while a folder is open
- **THEN** the board is filed in that folder

#### Scenario: Name is missing or too long
- **WHEN** a user tries to create a board with an empty name or one longer than 100 characters
- **THEN** no board is created and the user is told that the name is not valid

#### Scenario: Starting from a template instead
- **WHEN** a user opens the dialog for a new board and follows its link to templates
- **THEN** the templates page is shown
