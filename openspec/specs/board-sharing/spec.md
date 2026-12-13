# board-sharing Specification

## Purpose

Defines who may reach a board: the roles owner, editor and viewer, adding and removing members, invite links that carry a role and can be revoked, and what each role is allowed to do.

## Requirements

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

### Requirement: Invite links
The owner SHALL be able to create an invite link for the role editor and one for the role viewer. The owner SHALL be able to see and copy an existing link again and to revoke it. A link SHALL be an address under the public address of the instance that cannot be guessed.

#### Scenario: Creating a link
- **WHEN** the owner creates an invite link for the role editor
- **THEN** the link is shown and can be copied

#### Scenario: Link stays available
- **WHEN** the owner opens the board settings again later
- **THEN** the existing link is shown again, with its role and the day it was created

#### Scenario: One link per role
- **WHEN** the owner asks for an editor link while one exists
- **THEN** the existing link is returned and no second one is created

#### Scenario: Not the owner
- **WHEN** an editor or viewer requests the board's details
- **THEN** the answer contains no invite links
- **AND** a request by them to create or revoke one is refused

### Requirement: Joining through an invite link
A person who opens an invite link SHALL have to be signed in. The web app SHALL then show which board the link invites to, who owns it and with which role, and a button to join. Joining makes the person a member with the link's role. Opening the link alone SHALL change nothing.

#### Scenario: Joining
- **WHEN** a signed-in user who is not a member opens an editor link and activates "Join board"
- **THEN** the user is a member with the role editor and the board is opened

#### Scenario: Not signed in
- **WHEN** a person who is not signed in opens an invite link
- **THEN** the sign-in page is shown, and after signing in or registering the invitation is shown

#### Scenario: Opening without joining
- **WHEN** a signed-in user opens an invite link and leaves without activating "Join board"
- **THEN** the user is not a member

#### Scenario: Already a member
- **WHEN** a member opens a link whose role is not higher than their own
- **THEN** the page says that they are already a member and offers to open the board, and their role stays

#### Scenario: Higher role
- **WHEN** a viewer joins through an editor link
- **THEN** the viewer becomes editor

### Requirement: Revoking an invite link
Revoking an invite link SHALL stop it from working at once. People who joined through it stay members until the owner removes them. A link of a board in the trash does not work.

#### Scenario: Revoked link
- **WHEN** the owner revokes a link and a person opens it afterwards
- **THEN** the person is told that the link is no longer valid and does not become a member

#### Scenario: Earlier joiners stay
- **WHEN** the owner revokes a link through which a person joined
- **THEN** that person is still a member

#### Scenario: Board in the trash
- **WHEN** a person opens the invite link of a board that is in the trash
- **THEN** the person is told that the link is no longer valid

#### Scenario: Unknown link
- **WHEN** a person opens an invite address that was never issued
- **THEN** the person is told that the link is no longer valid

### Requirement: Board settings dialog
The web app SHALL show the settings of one board in a dialog over the current page, opened from the board menu and from the "Share" button on the board. For every member it SHALL show the name, the members with their roles, when the board was created, when and by whom it was last worked on, and when and by whom it was last opened.

#### Scenario: Opened from the tile menu
- **WHEN** a member activates "Settings" in the menu of a board
- **THEN** the dialog shows the board's name, its members with their roles and its details, and the overview stays behind it

#### Scenario: Opened from the board
- **WHEN** a member activates "Share" on the page of a board
- **THEN** the same dialog is shown

#### Scenario: Details
- **WHEN** the dialog is shown
- **THEN** it names the day the board was created, who last worked on it and when, and who last opened it and when

#### Scenario: Closing
- **WHEN** the user presses Escape or activates the close button
- **THEN** the dialog closes and focus returns to where it was opened from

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

### Requirement: Email to people added to a board

When the owner adds a person to a board by their email address and email delivery is
configured, the system SHALL send that person an email naming the owner, the board and
the role, with a link to the board. It SHALL send nothing to accounts whose address is
not confirmed or that are disabled, and nothing when someone joins through an invite
link.

#### Scenario: Added as an editor

- **WHEN** Ada adds Grace to the board "Design review" as an editor
- **THEN** Grace receives an email "Ada added you to the board "Design review"" with a link to the board

#### Scenario: Address not confirmed

- **WHEN** the owner adds a person whose address is not confirmed yet
- **THEN** no email is sent

#### Scenario: No email delivery

- **WHEN** email delivery is not configured
- **THEN** adding a member works as before and no email is sent

### Requirement: Suggesting registered people when adding members

While the owner types into the field for adding a person, the system SHALL suggest
registered people whose name or email address contains what was typed, once at least
three characters are typed. It SHALL suggest at most eight people, leave out disabled
accounts and the owner, and list matches that start with the typed text first.

#### Scenario: The owner types part of a name

- **WHEN** the owner types "gra" and Grace Hopper has an account
- **THEN** Grace Hopper is suggested with her name and email address

#### Scenario: Too short a search

- **WHEN** the owner has typed two characters
- **THEN** no one is suggested

#### Scenario: Choosing a suggestion

- **WHEN** the owner chooses a suggestion with the mouse or with the arrow keys and Enter
- **THEN** the field holds that person's email address, and Add adds them with the chosen role

### Requirement: Suggestions show who is already a member

Suggested people who are already members of the board SHALL be marked as such and SHALL
NOT be choosable. Only the owner of the board SHALL get suggestions; anyone else SHALL
be refused.

#### Scenario: A member matches

- **WHEN** a suggestion is already a member of the board
- **THEN** it reads "Already a member" and choosing it does nothing

#### Scenario: An editor asks for suggestions

- **WHEN** an editor of the board asks the server for suggestions
- **THEN** the server refuses with 403

### Requirement: History switch in the board settings
While board history is on for the instance, the board settings dialog SHALL show whether history is on for the board. The owner SHALL be able to switch it off and on there; other members SHALL see the state as text. While board history is off for the instance, the dialog SHALL show nothing about history.

#### Scenario: Owner
- **WHEN** the owner opens the settings of a board
- **THEN** a switch "Keep history" shows the board's state and can be changed

#### Scenario: Editor
- **WHEN** an editor opens the settings of a board
- **THEN** the dialog says whether history is kept, without a control to change it

#### Scenario: Off for the instance
- **WHEN** an administrator has switched history off and the owner opens the settings of a board
- **THEN** the dialog shows nothing about history

#### Scenario: Request of a non-owner
- **WHEN** an editor sends a request to switch history off for a board
- **THEN** the request is refused and the setting does not change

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

### Requirement: Width of the board settings dialog
The board settings dialog SHALL be up to 48rem wide, so that members, roles and links have room on a wide screen. On a narrower screen it SHALL take the width of the screen less a margin of 1rem on each side.

#### Scenario: Wide screen
- **WHEN** the dialog is opened in a window 1440 pixels wide
- **THEN** it is 48rem wide and in the middle of the window

#### Scenario: Phone
- **WHEN** the dialog is opened on a phone
- **THEN** it takes the width of the screen less 1rem on each side
