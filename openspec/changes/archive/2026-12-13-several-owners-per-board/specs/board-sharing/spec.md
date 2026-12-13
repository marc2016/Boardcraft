## MODIFIED Requirements

### Requirement: Roles
Every member of a board SHALL have exactly one role: owner, editor or viewer. A board SHALL have at least one owner at any time and MAY have several; the user who creates a board is its first owner. Owners may do everything; editors may change the board; viewers may only look at it and react to its sticky notes. Nobody SHALL be able to take the owner role away from the last owner of a board or remove the last owner.

#### Scenario: Creator is owner
- **WHEN** a user creates a board
- **THEN** the user is its only member, with the role owner

#### Scenario: Owner is fixed
- **WHEN** anyone tries to set the role of the only owner of a board to editor or viewer, or to remove the only owner
- **THEN** the request is refused and nothing changes

#### Scenario: Viewer reacts
- **WHEN** a viewer opens a board
- **THEN** they can react to sticky notes and take their own reactions back, and they cannot change any element

### Requirement: Changing and removing members
An owner SHALL be able to change the role of another member between owner, editor and viewer and to remove another member, owners included, as long as the board keeps an owner. A removed person no longer sees the board. Every member SHALL be able to leave a board, an owner only while the board has another owner. Members through a shared folder are changed, removed and leave on the folder instead (see folder-sharing), except that an owner can make them owner.

#### Scenario: Changing a role
- **WHEN** an owner changes a member from editor to viewer
- **THEN** the member can no longer rename the board

#### Scenario: Removing a member
- **WHEN** an owner removes a member
- **THEN** the board disappears from that person's overview, and its address shows "Board not found" to them

#### Scenario: Leaving
- **WHEN** a viewer leaves a board
- **THEN** the board disappears from the viewer's overview and the viewer is no longer listed as a member

#### Scenario: Owner leaves
- **WHEN** one of two owners leaves a board
- **THEN** the board disappears from their overview and the other owner is its only owner

#### Scenario: Only owner leaves
- **WHEN** the only owner of a board tries to leave it
- **THEN** the request is refused and nothing changes

#### Scenario: Taking the owner role away
- **WHEN** Ada and Grace own a board and Ada sets Grace's role to editor
- **THEN** Grace is an editor and Ada is the only owner

#### Scenario: Removing somebody else
- **WHEN** an editor tries to remove another member
- **THEN** the request is refused

### Requirement: Board settings are graded by role
The board settings dialog SHALL offer only what the user's role allows. Viewers see everything and change nothing. Editors can rename the board. Owners can additionally add members, change their roles, remove them, make them owners, create and revoke invite links, create and revoke guest links, remove guests, and delete the board. Email addresses of members SHALL be shown to owners only. Guest links and guests SHALL be shown to owners only.

#### Scenario: Viewer
- **WHEN** a viewer opens the dialog
- **THEN** the name is shown as text, and there are no controls for members, links or deleting

#### Scenario: Editor
- **WHEN** an editor opens the dialog
- **THEN** the name can be changed, and there are no controls for members, links or deleting

#### Scenario: Owner
- **WHEN** an owner opens the dialog
- **THEN** it offers adding a member, a role control and "Remove" for every other member, "Make owner" for every other member who is not an owner, the invite links, the guest links with their guests while guest links are switched on, and "Delete board"

#### Scenario: Other owners
- **WHEN** an owner opens the dialog of a board with another owner
- **THEN** the role control of the other owner shows "Owner" and offers editor and viewer, and the dialog offers to leave the board as well as to delete it

#### Scenario: Email addresses
- **WHEN** a member who is not an owner opens the dialog
- **THEN** the members are listed by name without their email addresses

#### Scenario: Invite link exists
- **WHEN** an owner opens the dialog of a board that has an invite link
- **THEN** the link is shown with its role, a button to copy it and a button to revoke it

## REMOVED Requirements

### Requirement: Transferring ownership
**Reason**: A board can have several owners; making a member owner no longer takes the role away from the owner who does it.
**Migration**: To hand a board over, make the person owner and then leave the board. See "Several owners".

## ADDED Requirements

### Requirement: Several owners
An owner SHALL be able to make another member of the board an owner as well. The owner who does it SHALL stay owner. The other members, the invite links and the content SHALL stay as they are. A person who is not a member, or whose account is disabled, SHALL NOT be made owner. A board in the trash SHALL be in the trash of each of its owners, and each of them can restore it or delete it for good.

#### Scenario: Making an owner
- **WHEN** an owner makes a viewer owner
- **THEN** that person is an owner and the owner who did it is still an owner

#### Scenario: Confirmation
- **WHEN** an owner chooses "Make owner" for a member
- **THEN** a question names the member and says that they can then manage the board, remove people including owners, and delete the board, and nothing changes before it is confirmed

#### Scenario: Narrow screen
- **WHEN** an owner opens the dialog on a screen 390 px wide and chooses "Make owner"
- **THEN** the controls of every member and the question are fully visible without moving the dialog sideways

#### Scenario: Not an owner
- **WHEN** an editor tries to make anybody an owner
- **THEN** the request is refused

#### Scenario: Not a member
- **WHEN** an owner tries to make a person owner who is not a member of the board
- **THEN** the request is refused and nothing changes

#### Scenario: Open board
- **WHEN** a member is made owner while they have the board open
- **THEN** their role there changes without reloading

#### Scenario: Trash
- **WHEN** one of two owners deletes a board
- **THEN** it is in the trash of both owners, and either of them can restore it
