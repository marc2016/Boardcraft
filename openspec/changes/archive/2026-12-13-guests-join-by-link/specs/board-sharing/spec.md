## MODIFIED Requirements

### Requirement: Access requires membership
The server SHALL answer requests about a board only for its members. For everyone else it SHALL answer as if the board did not exist. Administrators of the instance have no access to boards they are not a member of. The only exceptions SHALL be the link of an open note inbox, which allows reading the board's name and the inbox label and adding notes to that inbox, and a valid guest link, which allows joining the board as a guest as guest-access describes.

#### Scenario: Not a member
- **WHEN** a signed-in user who is not a member requests a board, its members or its links
- **THEN** the answer is "not found", the same as for a board that does not exist

#### Scenario: Not signed in
- **WHEN** a request about a board arrives without a signed-in user
- **THEN** it is refused as not signed in

#### Scenario: Administrator
- **WHEN** an administrator who is not a member requests a board
- **THEN** the answer is "not found"

#### Scenario: Role too low
- **WHEN** a member requests something their role does not allow
- **THEN** the request is refused and nothing changes

#### Scenario: Inbox link
- **WHEN** somebody who is not signed in uses the link of an open note inbox
- **THEN** they can read the board's name and the inbox label and add notes to that inbox, and every other request about the board is still refused as not signed in

#### Scenario: Guest link
- **WHEN** somebody who is not signed in joins through a valid guest link
- **THEN** they can open that board live as a guest, and every request of the signed-in API is still refused as not signed in

### Requirement: Board settings are graded by role
The board settings dialog SHALL offer only what the user's role allows. Viewers see everything and change nothing. Editors can rename the board. The owner can additionally add members, change their roles, remove them, make one of them the owner, create and revoke invite links, create and revoke guest links, remove guests, and delete the board. Email addresses of members SHALL be shown to the owner only. Guest links and guests SHALL be shown to the owner only.

#### Scenario: Viewer
- **WHEN** a viewer opens the dialog
- **THEN** the name is shown as text, and there are no controls for members, links or deleting

#### Scenario: Editor
- **WHEN** an editor opens the dialog
- **THEN** the name can be changed, and there are no controls for members, links or deleting

#### Scenario: Owner
- **WHEN** the owner opens the dialog
- **THEN** it offers adding a member, a role control, "Make owner" and "Remove" for every other member, the invite links, the guest links with their guests while guest links are switched on, and "Delete board"

#### Scenario: Email addresses
- **WHEN** a member who is not the owner opens the dialog
- **THEN** the members are listed by name without their email addresses

#### Scenario: Invite link exists
- **WHEN** the owner opens the dialog of a board that has an invite link
- **THEN** the link is shown with its role, a button to copy it and a button to revoke it
