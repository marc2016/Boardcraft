## MODIFIED Requirements

### Requirement: Roles
Every member of a board SHALL have exactly one role: owner, editor or viewer. A board has exactly one owner at any time: the user who created it, until ownership is transferred. The owner may do everything; editors may change the board; viewers may only look at it. The owner's role cannot be changed through the role of a member, and the owner cannot be removed or leave.

#### Scenario: Creator is owner
- **WHEN** a user creates a board
- **THEN** the user is its only member, with the role owner

#### Scenario: Owner is fixed
- **WHEN** anyone tries to set the role of the owner to editor or viewer, to set a member's role to owner, or to remove the owner
- **THEN** the request is refused

### Requirement: Board settings are graded by role
The board settings dialog SHALL offer only what the user's role allows. Viewers see everything and change nothing. Editors can rename the board. The owner can additionally add members, change their roles, remove them, make one of them the owner, create and revoke invite links, and delete the board. Email addresses of members SHALL be shown to the owner only.

#### Scenario: Viewer
- **WHEN** a viewer opens the dialog
- **THEN** the name is shown as text, and there are no controls for members, links or deleting

#### Scenario: Editor
- **WHEN** an editor opens the dialog
- **THEN** the name can be changed, and there are no controls for members, links or deleting

#### Scenario: Owner
- **WHEN** the owner opens the dialog
- **THEN** it offers adding a member, a role control, "Make owner" and "Remove" for every other member, the invite links, and "Delete board"

#### Scenario: Email addresses
- **WHEN** a member who is not the owner opens the dialog
- **THEN** the members are listed by name without their email addresses

#### Scenario: Invite link exists
- **WHEN** the owner opens the dialog of a board that has an invite link
- **THEN** the link is shown with its role, a button to copy it and a button to revoke it

## ADDED Requirements

### Requirement: Transferring ownership
The owner SHALL be able to make another member of the board its owner. The previous owner SHALL become an editor. The other members, the invite links and the content SHALL stay as they are. A person who is not a member, or whose account is disabled, SHALL NOT be made owner.

#### Scenario: Transferring
- **WHEN** the owner makes a viewer the owner
- **THEN** that person is the owner and the previous owner is an editor

#### Scenario: Confirmation
- **WHEN** the owner chooses "Make owner" for a member
- **THEN** a question names the member and says that the owner becomes an editor, and nothing changes before it is confirmed

#### Scenario: After transferring
- **WHEN** the owner has confirmed the transfer
- **THEN** the dialog shows the board as an editor sees it

#### Scenario: Narrow screen
- **WHEN** the owner opens the dialog on a screen 390 px wide and chooses "Make owner"
- **THEN** the controls of every member and the question are fully visible without moving the dialog sideways

#### Scenario: Not the owner
- **WHEN** an editor tries to make anybody the owner
- **THEN** the request is refused

#### Scenario: Not a member
- **WHEN** the owner tries to make a person the owner who is not a member of the board
- **THEN** the request is refused and nothing changes

#### Scenario: Open board
- **WHEN** ownership is transferred while the new owner has the board open
- **THEN** the new owner's role there changes without reloading
