# board-templates Specification

## Purpose

Defines templates: snapshots of boards that the owner publishes for every user of the instance, the page that lists them, starting a new board from one, rating them, and removing them.

## Requirements

### Requirement: Publishing a board as a template
The owner of a board SHALL be able to publish it as a template, giving a name of 1 to 100 characters and an optional description of at most 500 characters, both after surrounding whitespace is removed. Publishing SHALL take a snapshot of the board's elements, background and preview picture. The person who publishes it is the template's author. A board SHALL be the source of at most one template.

#### Scenario: Owner publishes
- **WHEN** the owner publishes the board "Retro" as the template "Team retrospective" with a description
- **THEN** the template is listed for every user of the instance with that name, the description, the owner as author and a picture of the board

#### Scenario: Editor or viewer cannot publish
- **WHEN** an editor or a viewer of a board tries to publish it as a template
- **THEN** the request is refused and no template is created

#### Scenario: Name is missing or too long
- **WHEN** the owner tries to publish with an empty name, a name longer than 100 characters or a description longer than 500 characters
- **THEN** no template is created and the owner is told which entry is not valid

#### Scenario: Board already has a template
- **WHEN** the owner tries to publish a board that is already the source of a template
- **THEN** no second template is created and the owner is offered to update the existing one

### Requirement: A template is a snapshot
A template SHALL keep the content it had when it was published or last updated. Work on the source board SHALL NOT change the template. Deleting the source board, moving it to the trash or deleting it for good SHALL NOT remove the template. A template SHALL NOT be a board that anybody can open or edit, and it SHALL NOT appear in any person's board overview, views or trash.

#### Scenario: Later work does not change the template
- **WHEN** the owner adds a sticky note to the source board after publishing
- **THEN** a board started from the template does not contain that note

#### Scenario: Source board is deleted
- **WHEN** the owner deletes the source board for good
- **THEN** the template is still listed and can still be used

#### Scenario: Template is not a board
- **WHEN** a user opens their overview or tries to open the template's content as a board
- **THEN** the template is not shown as a board and opening it answers "Board not found"

### Requirement: Updating and editing a template
The author SHALL be able to update a template from its source board while that board exists and the author is still its owner, which replaces the snapshot and keeps the ratings. The author SHALL be able to change the name and description of a template at any time.

#### Scenario: Update from the board
- **WHEN** the author changes the source board and then updates the template
- **THEN** a board started from the template afterwards has the new content, and the template's ratings are unchanged

#### Scenario: Changing the details
- **WHEN** the author changes the name and description of a template
- **THEN** every user sees the new name and description

#### Scenario: Somebody else tries to change a template
- **WHEN** a user who is not the author tries to update a template or change its details
- **THEN** the request is refused

#### Scenario: Source board is gone
- **WHEN** the source board was deleted for good or the author is no longer its owner
- **THEN** the template can no longer be updated from a board, but its details can still be changed

### Requirement: Removing a template
The author of a template and every administrator SHALL be able to remove it. A removed template is gone for every user together with its ratings. Boards that were started from it stay as they are. When the account of an author is deleted, their templates SHALL stay and be shown without an author.

#### Scenario: Author removes
- **WHEN** the author removes a template and confirms
- **THEN** it is no longer listed for anybody
- **AND** boards started from it keep their content

#### Scenario: Administrator removes
- **WHEN** an administrator removes a template of another user
- **THEN** it is no longer listed for anybody

#### Scenario: Other user cannot remove
- **WHEN** a user who is neither the author nor an administrator tries to remove a template
- **THEN** the request is refused

#### Scenario: Author's account is deleted
- **WHEN** the account of a template's author is deleted
- **THEN** the template is still listed and shows no author

### Requirement: Templates page
The web app SHALL have a templates page that shows every template of the instance to every signed-in user as tiles. A tile SHALL show the template's picture, its name, its author, its description, its average rating and the number of ratings. A user SHALL be able to open a larger picture of a template.

#### Scenario: Templates of others are listed
- **WHEN** a user opens the templates page while another user has published a template
- **THEN** the template is shown as a tile with its picture, name, author, description and rating

#### Scenario: No templates yet
- **WHEN** a user opens the templates page and no template exists
- **THEN** the page says that there are no templates yet and explains how to publish a board as one

#### Scenario: Larger picture
- **WHEN** a user opens the picture of a template
- **THEN** a larger picture of the template's content is shown together with its name, description and a button "Use template"

#### Scenario: Picture is for signed-in users only
- **WHEN** somebody who is not signed in asks for the picture of a template
- **THEN** the request is refused

### Requirement: Order and search of templates
The templates page SHALL offer the orders "Best rated" and "Newest", and a search field that narrows the templates to those whose name or description contains the typed text, ignoring letter case. "Best rated" orders by average rating, highest first, then by number of ratings; templates without ratings come last. "Newest" orders by the time of publishing, newest first.

#### Scenario: Best rated first
- **WHEN** one template has an average of 4.5 stars and another one of 3 stars
- **THEN** with the order "Best rated" the first one is shown before the second

#### Scenario: Searching
- **WHEN** a user types "retro" into the search field
- **THEN** only templates whose name or description contains "retro" in any letter case are shown

### Requirement: Starting a board from a template
A signed-in user SHALL be able to start a new board from any template. The new board is named after the template unless the user changes the name before creating it; the name rules of creating a board apply. The board gets the template's elements and background, its preview picture is the template's picture, the user becomes its owner and only member, and it is filed in the top level. After creating it the web app SHALL open the new board.

#### Scenario: Using a template
- **WHEN** a user uses the template "Team retrospective"
- **THEN** a board named "Team retrospective" with the template's content is created, owned by the user, and opened

#### Scenario: Changing the name
- **WHEN** a user changes the name to "Retro March" before creating the board
- **THEN** the new board is named "Retro March"

#### Scenario: New board is independent
- **WHEN** a user changes a board started from a template
- **THEN** neither the template nor other boards started from it change

#### Scenario: Template was removed meanwhile
- **WHEN** a user uses a template that was removed after the page was loaded
- **THEN** no board is created and the user is told that the template no longer exists

### Requirement: Rating a template
Every signed-in user except a template's author SHALL be able to rate the template with one to five whole stars. A user has at most one rating per template; rating again replaces it, and the user SHALL be able to take it back. The template shows the user's own rating next to the average.

#### Scenario: Rating
- **WHEN** a user gives a template four stars
- **THEN** the template's number of ratings grows by one, its average includes the four stars, and the user sees their four stars

#### Scenario: Changing a rating
- **WHEN** a user who gave four stars gives two stars
- **THEN** the number of ratings stays the same and the average uses two stars instead of four

#### Scenario: Taking a rating back
- **WHEN** a user takes their rating back
- **THEN** the number of ratings shrinks by one and the average no longer includes it

#### Scenario: Author cannot rate
- **WHEN** the author tries to rate their own template
- **THEN** the request is refused

#### Scenario: Out of range
- **WHEN** a rating of 0 or 6 stars, or of a fraction, is sent
- **THEN** the request is refused and the rating stays as it was

#### Scenario: Keyboard
- **WHEN** a user moves to the stars of a template with the keyboard
- **THEN** a rating can be chosen and changed with the keyboard, and the chosen value is announced to assistive technology
