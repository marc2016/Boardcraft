# boards Specification

## Purpose

Defines the boards a person has: the overview with tiles and preview pictures, creating, renaming and deleting boards, folders, search, the views of the overview and the trash.

## Requirements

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

### Requirement: Preview for boards that arrive whole
A board that has content but no preview picture yet, such as an imported board or one made from a template, SHALL get its picture when an editor or owner first opens it, without a change. Empty boards keep the placeholder; viewers and guests make no picture.

#### Scenario: Preview of an imported board
- **WHEN** a person imports a board file, opens the new board without changing anything and goes back to the overview
- **THEN** the tile shows a picture of the imported board

#### Scenario: Viewer opens a board without picture
- **WHEN** a viewer opens a board with content that has no picture
- **THEN** no picture is stored

### Requirement: Views of the overview
The overview SHALL offer the views "All boards", "Recent" and "Shared with me". "Recent" shows the boards the user opened, latest first, at most 12. "Shared with me" shows the boards owned by others. Both ignore folders.

#### Scenario: Recent
- **WHEN** a user opens two boards one after the other and then opens "Recent"
- **THEN** both are listed, the one opened last first

#### Scenario: Never opened
- **WHEN** a user has a board they never opened
- **THEN** it is not listed under "Recent"

#### Scenario: Shared with me
- **WHEN** a user opens "Shared with me"
- **THEN** only boards owned by other people are listed, including those the user filed in a folder

### Requirement: Search
The overview SHALL have a search field that narrows the boards of the current view to those whose name contains the typed text, ignoring letter case. In "All boards" the search SHALL include boards inside folders. The search SHALL run on the server, so that it also finds boards that are not loaded yet.

#### Scenario: Narrowing by name
- **WHEN** a user types "plan" into the search field
- **THEN** only boards whose name contains "plan" in any letter case are shown

#### Scenario: Board in a folder is found
- **WHEN** a user searches in "All boards" for a board that lies in a folder
- **THEN** the board is shown

#### Scenario: Nothing found
- **WHEN** no board matches the typed text
- **THEN** the overview says that no board matches

#### Scenario: Board beyond the first page is found
- **WHEN** a user with 100 boards searches for the name of the board worked on longest ago
- **THEN** that board is shown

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

### Requirement: Renaming a board
The owner and editors of a board SHALL be able to rename it. The new name is shown to all members.

#### Scenario: Editor renames
- **WHEN** an editor renames a board
- **THEN** every member sees the new name

#### Scenario: Viewer cannot rename
- **WHEN** a viewer tries to rename a board
- **THEN** the request is refused and the name stays

### Requirement: Trash
Deleting a board SHALL move it to the trash of its owner. A board in the trash is not shown to any member and cannot be opened. The owner SHALL be able to restore it, which brings it back for all members as it was, or delete it for good. Boards are deleted for good automatically 30 days after they were moved to the trash. Only the owner can delete a board.

#### Scenario: Deleting
- **WHEN** the owner deletes a board
- **THEN** it disappears from the overview of every member and appears in the owner's view "Trash"
- **AND** the trash says when it will be deleted for good

#### Scenario: Opening a deleted board
- **WHEN** a member opens the address of a board that is in the trash
- **THEN** "Board not found" is shown

#### Scenario: Restoring
- **WHEN** the owner restores a board from the trash
- **THEN** it is shown in the overview of every member again, with its members and name unchanged

#### Scenario: Deleting for good
- **WHEN** the owner deletes a board in the trash for good and confirms
- **THEN** the board is gone and cannot be restored

#### Scenario: Automatic deletion
- **WHEN** a board has been in the trash for more than 30 days
- **THEN** it is deleted for good without anyone acting

#### Scenario: Member who is not the owner
- **WHEN** an editor or viewer tries to delete a board
- **THEN** the request is refused

#### Scenario: Trash of another person
- **WHEN** a user opens "Trash"
- **THEN** only boards the user owns are listed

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

### Requirement: Board details
The server SHALL record for every board when it was created, when and by whom it was last worked on, and when and by whom it was last opened. Creating and renaming a board count as work on it. Opening the page of a board counts as opening it; looking at its settings does not.

#### Scenario: After creating
- **WHEN** a user creates a board
- **THEN** its details name the time of creation and the user as the one who last worked on it

#### Scenario: Opened by a member
- **WHEN** a member opens the page of a board
- **THEN** its details name that member as the one who was last on it, and the time

#### Scenario: Settings do not count
- **WHEN** a member opens the settings of a board without opening the board
- **THEN** the details still name whoever opened the board before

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

### Requirement: Overview on phones and tablets
The overview of boards, with its views, search and folders, SHALL fit a phone and a tablet in portrait and in landscape without the page scrolling sideways, and its controls SHALL take at least 44 × 44 px on a device whose main pointer is coarse.

#### Scenario: Phone in portrait
- **WHEN** a user opens the overview on a phone held upright
- **THEN** the tiles fill the width in one column, and the page scrolls only up and down

#### Scenario: Phone in landscape
- **WHEN** the user turns the phone to landscape
- **THEN** the tiles take two or more columns and the page still does not scroll sideways

#### Scenario: Board menu by finger
- **WHEN** a user taps the menu button of a tile on a phone
- **THEN** the board menu opens and each entry can be hit with a finger

### Requirement: Dragging boards into folders
In the overview, a board tile SHALL be draggable with a mouse onto a folder tile, which files the board in that folder, and from inside a folder onto "All boards" in the path or in the sidebar, which moves it back to the top level. A target SHALL show while a board is dragged over it. The menu entry "Move to folder" SHALL stay as the way without dragging.

#### Scenario: Into a folder
- **WHEN** a user drags the tile of "Roadmap" onto the folder tile "Clients"
- **THEN** "Roadmap" is no longer at the top level, the folder tile counts one board more, and opening "Clients" shows it

#### Scenario: Out of a folder
- **WHEN** a user in the folder "Clients" drags the tile of "Roadmap" onto "All boards" in the sidebar
- **THEN** "Roadmap" is shown at the top level again

#### Scenario: Dropped where it is
- **WHEN** a user drops a board on the folder it is already in
- **THEN** nothing changes

### Requirement: Boards a page at a time
The overview SHALL load the boards of a view a page at a time, 48 boards per page, in its order. When a view holds more boards than are shown, the overview SHALL say how many of how many are shown and offer to show more; showing more SHALL add the next page below the boards already shown.

#### Scenario: First page
- **WHEN** a user with 60 boards at the top level opens "All boards"
- **THEN** the 48 boards worked on last are shown, with a note that 48 of 60 boards are shown and a way to show more

#### Scenario: Showing more
- **WHEN** the user then chooses to show more
- **THEN** all 60 boards are shown and the way to show more is gone

#### Scenario: Few boards
- **WHEN** a view holds no more than 48 boards
- **THEN** all of them are shown and nothing offers to show more

#### Scenario: Folder tiles count on the server
- **WHEN** a folder holds 70 boards of the user
- **THEN** its tile says 70 boards, though none of them is loaded

### Requirement: Paging after a change
A new search, another view or another folder SHALL start the overview at the first page again. After the user changes a board or a folder, the overview SHALL show as many boards as before, brought up to date. While the boards of a new search, view or folder load, the overview SHALL show neither the boards of the previous one nor its folder tiles; the folder tiles SHALL show together with the boards.

#### Scenario: Rename after showing more
- **WHEN** a user shows 96 boards and renames one of them
- **THEN** 96 boards are still shown, with the new name

#### Scenario: New search
- **WHEN** a user who shows 96 boards types into the search field
- **THEN** at most the first 48 matching boards are shown

#### Scenario: Clearing the search
- **WHEN** a user in "All boards" with a folder clears a search that found nothing
- **THEN** the folder tiles appear together with the boards, never above an empty or loading list
