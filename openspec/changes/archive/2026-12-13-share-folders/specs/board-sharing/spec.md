## MODIFIED Requirements

### Requirement: Adding members directly
The owner SHALL be able to add a person as editor or viewer by the email address of the person's account. The board then appears in that person's overview.

#### Scenario: Adding an editor
- **WHEN** the owner adds the email address of an existing account as editor
- **THEN** the person is listed as a member with the role editor
- **AND** the board appears in the person's overview and under "Shared with me"

#### Scenario: No such account
- **WHEN** the owner adds an email address that no account has
- **THEN** nobody is added, and the owner is told that there is no account with this address and that an invite link can be sent instead

#### Scenario: Already a member
- **WHEN** the owner adds a person who is already a direct member
- **THEN** nothing changes and the owner is told so

#### Scenario: Member through a folder
- **WHEN** the owner adds a person who is a member only through a shared folder
- **THEN** the person becomes a direct member with the role given

#### Scenario: Not the owner
- **WHEN** an editor or viewer tries to add a member
- **THEN** the request is refused

### Requirement: Changing and removing members
The owner SHALL be able to change a member's role between editor and viewer and to remove a member. A removed person no longer sees the board. Every member except the owner SHALL be able to leave a board. Members through a shared folder are changed, removed and leave on the folder instead (see folder-sharing).

#### Scenario: Changing a role
- **WHEN** the owner changes a member from editor to viewer
- **THEN** the member can no longer rename the board

#### Scenario: Removing a member
- **WHEN** the owner removes a member
- **THEN** the board disappears from that person's overview, and its address shows "Board not found" to them

#### Scenario: Leaving
- **WHEN** a viewer leaves a board
- **THEN** the board disappears from the viewer's overview and the viewer is no longer listed as a member

#### Scenario: Removing somebody else
- **WHEN** an editor tries to remove another member
- **THEN** the request is refused
