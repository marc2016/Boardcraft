# guest-access Specification

## Purpose

Lets people without an account onto a whole board, live, through a guest link from its owner: what guests may and may not do, how long a link works, how guests are shown and removed, and the limits that protect boards and the instance.

## Requirements

### Requirement: Guest links
The owner of a board SHALL be able to create a guest link to view the board and a guest link to edit it, at most one of each at a time, as long as an administrator has switched guest links on. When creating a link, the owner SHALL pick its lifetime: 1 day, 7 days, 30 days or until revoked; 7 days is preselected. A guest link SHALL be an address under the public address of the instance that cannot be guessed, and SHALL be different from every invite link.

#### Scenario: Creating a guest link
- **WHEN** the owner creates a guest link to edit with the lifetime 7 days
- **THEN** the link is shown with the role "Can edit", the day it ends and buttons to copy and revoke it

#### Scenario: One link per role
- **WHEN** the owner asks for a guest link to view while one exists
- **THEN** the existing link is returned and no second one is created

#### Scenario: Not the owner
- **WHEN** an editor, a viewer or a guest tries to create, see or revoke a guest link
- **THEN** the request is refused, and the board details given to them contain no guest links

#### Scenario: Switched off
- **WHEN** guest links are switched off for the instance
- **THEN** the board settings offer no guest links, and a request to create one is refused

### Requirement: Guest links end
A guest link SHALL stop working when the owner revokes it, when its lifetime has run out, while the board is in the trash and while guest links are switched off. Its guests SHALL then be taken off the board within a few seconds, and opening the link SHALL say that it is no longer valid, without naming the board. A revoked or run-out link SHALL never work again.

#### Scenario: Revoked while guests are on the board
- **WHEN** the owner revokes a guest link while two guests of it have the board open
- **THEN** both are taken off the board and see that their access ended, and their next attempt to open the link says it is no longer valid

#### Scenario: Lifetime runs out
- **WHEN** the lifetime of a guest link ends
- **THEN** its guests are taken off the board, and the link is no longer valid

#### Scenario: Board in the trash
- **WHEN** the owner moves the board to the trash
- **THEN** all guests are taken off the board, and the guest links are no longer valid

#### Scenario: Unknown link
- **WHEN** somebody opens a guest address that was never issued
- **THEN** the page says that the link is no longer valid, the same as for a revoked one

### Requirement: Joining as a guest
Opening a guest link SHALL show the board's name, whether the link allows viewing or editing, and a field for a name; a signed-in person sees the field once they choose to join as a guest. Activating "Join" with a name of 1 to 40 characters SHALL open the board live. The name SHALL be remembered on the device. Opening the link alone SHALL change nothing. Joining as a guest SHALL never make anybody a member of the board and SHALL never sign anybody in.

#### Scenario: Joining
- **WHEN** a person without an account opens a guest link to edit, enters "Kim" and activates "Join"
- **THEN** the board opens live, and the other people on the board see "Kim" with the tag "Guest"

#### Scenario: No name
- **WHEN** the person activates "Join" with an empty name
- **THEN** the page asks for a name and nothing happens

#### Scenario: Coming back
- **WHEN** a guest closes the tab and opens the same guest link again on the same device while it is valid
- **THEN** the board opens again under the same guest, without asking for the name again

#### Scenario: Signed-in user
- **WHEN** a signed-in user who is not a member opens a guest link, chooses "Join as a guest" and joins with a name
- **THEN** they are on the board as a guest, the board does not appear in their overview, and they are not listed as a member

### Requirement: What guests may do
A guest SHALL see the whole board live, with the cursors of the people on it. A guest of a link to view SHALL change nothing. A guest of a link to edit SHALL be able to add, change, move and delete elements, undo and redo their own changes, and start, pause and reset timers, like an editor.

#### Scenario: Guest with a view link
- **WHEN** a guest of a link to view tries to move a sticky note
- **THEN** the note does not move, and the toolbar offers no tools that change the board

#### Scenario: Guest with an edit link
- **WHEN** a guest of a link to edit adds a sticky note
- **THEN** every person on the board sees the note at once

### Requirement: What guests may never do
No guest SHALL be able to comment on elements, send live reactions, park elements, open or close note inboxes, upload or add images, files or videos, open the time machine, export, print or duplicate the board, or open the board settings. The server SHALL refuse every such request from a guest and change nothing.

#### Scenario: Reaction refused
- **WHEN** a guest's browser sends a live reaction or a comment on a sticky note
- **THEN** the server refuses it and nobody sees it; reactions to sticky notes are not refused

#### Scenario: Upload refused
- **WHEN** a guest of a link to edit pastes an image file
- **THEN** no image is added, and the board does not change

#### Scenario: Not offered
- **WHEN** a guest has the board open
- **THEN** there is no "Share" button, no board menu, no comments, no time machine and no PDF export

### Requirement: Guests see nothing about people
The server SHALL give a guest only the board's name, its background, its elements, the live state of the board and, for the people currently on it, their name, colour and whether they are a guest. It SHALL give a guest no email addresses, no members list, no invite or guest links, and nothing about other boards or the instance.

#### Scenario: People on the board
- **WHEN** a guest has the board open while two members are on it
- **THEN** the guest sees their names and cursors, but no email addresses

#### Scenario: Other endpoints
- **WHEN** a guest's browser calls any endpoint of the signed-in API
- **THEN** it is refused as not signed in

### Requirement: Guests are shown and can be removed
Guests SHALL appear among the people on the board with their name and the tag "Guest". The owner SHALL see in the board settings, for each guest link, the guests who joined through it and when they were last on the board, and SHALL be able to remove a guest. A removed guest SHALL be taken off the board within a few seconds and SHALL not be able to come back through the same device without joining again under a new name; the link keeps working for others.

#### Scenario: Removing a guest
- **WHEN** the owner removes the guest "Kim"
- **THEN** Kim is taken off the board and sees that their access ended, and other guests of the same link stay

#### Scenario: History
- **WHEN** a guest changed a note and a member looks at the history of the board
- **THEN** the change is shown with the guest's name and the tag "Guest"

### Requirement: Limits for guests
The server SHALL allow at most 20 joins through guest links per network address in 10 minutes and at most 30 guests connected to one board at the same time. A guest's messages on the board SHALL be subject to the same limits as a member's. A refused join SHALL change nothing and SHALL say why, without telling anything about the board beyond what the link page shows.

#### Scenario: Too many joins
- **WHEN** one network address joins for the 21st time within 10 minutes
- **THEN** the join is refused, and the page says to wait a moment

#### Scenario: Board full of guests
- **WHEN** 30 guests are connected to a board and a 31st tries to open it
- **THEN** the 31st is told that the board has too many guests right now, and the others stay

### Requirement: Choosing between account and guest
A signed-in person who opens a guest link that works SHALL first choose between "Join with my account" and "Join as a guest". People without an account SHALL see no choice. A browser that already joined the link as a guest SHALL go straight to the board.

#### Scenario: The choice
- **WHEN** a signed-in user opens a guest link they have not joined as a guest
- **THEN** the page shows the board's name, what the link allows, and the two ways to join

### Requirement: Joining a guest link with the account
Joining with the account SHALL make the person a member of the board with the role of the link and open the board as a member. A role they already have SHALL never be lowered, and an owner SHALL stay owner. It SHALL only work while the link works: guest links switched on, the link neither run out nor revoked, the board not in the trash. The membership SHALL stay when the link ends; the owner removes it like any other.

#### Scenario: Joining with the account
- **WHEN** a signed-in user who is not a member opens a guest link to view and activates "Join with my account"
- **THEN** they are a viewer of the board, the board opens and appears in their overview

#### Scenario: Never lower
- **WHEN** an editor of the board joins a guest link to view with the account
- **THEN** they stay an editor

#### Scenario: Link no longer works
- **WHEN** the link was revoked or ran out, or guest links were switched off, before the person activates "Join with my account"
- **THEN** the page says the guest link is no longer valid and nobody becomes a member

#### Scenario: Link ends later
- **WHEN** the owner revokes the link after a person joined with the account
- **THEN** the person stays a member until the owner removes them
