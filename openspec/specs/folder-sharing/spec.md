# folder-sharing Specification

## Purpose

Folders their owner shares with other people: sharing a folder makes the people members of the boards the owner owns in it, at any depth, and shows them the folder read only.

## Requirements

### Requirement: Sharing a folder
The owner of a folder SHALL be able to share it with registered people by their email address, each as editor or viewer, to change their role and to remove them. The folder menu SHALL offer "Share…" for the owner's own folders, which opens a dialog with the people the folder is shared with and a field to add one, with suggestions as when adding board members. Nobody else SHALL be able to change who a folder is shared with.

#### Scenario: Sharing with an editor
- **WHEN** the owner of "Clients" adds the email address of an existing account as editor
- **THEN** the person is listed in the dialog with the role editor
- **AND** the tile of "Clients" shows that it is shared with one person

#### Scenario: No such account
- **WHEN** the owner adds an email address that no account has
- **THEN** nobody is added, and the owner is told that there is no account with this address

#### Scenario: Not the owner
- **WHEN** a person the folder is shared with tries to add, change or remove somebody
- **THEN** the request is refused

### Requirement: Boards in a shared folder
Every board that the folder's owner owns and has filed in a shared folder, or in a folder inside it at any depth, SHALL have the people the folder is shared with as members, with their role on the folder. When the owner files or creates a board there, it SHALL get them; when the owner files it elsewhere, or moves or deletes folders so that it no longer lies in the shared folder, it SHALL lose them. Boards in the folder that the folder's owner does not own SHALL NOT be shared by it.

#### Scenario: Existing boards
- **WHEN** the owner shares "Clients", which holds the board "Roadmap" and the folder "Acme" with the board "Offer", with a viewer
- **THEN** the viewer is a member of "Roadmap" and "Offer" with the role viewer

#### Scenario: A board filed later
- **WHEN** the owner moves the board "Budget" into the shared folder "Clients"
- **THEN** the people "Clients" is shared with become members of "Budget"

#### Scenario: A board filed out
- **WHEN** the owner moves "Roadmap" out of the shared folder "Clients"
- **THEN** the people who were members only through "Clients" are no longer members of "Roadmap", and its address shows "Board not found" to them

#### Scenario: Board of somebody else in the folder
- **WHEN** the owner of "Clients" has filed there a board that another person owns
- **THEN** sharing "Clients" does not make anybody a member of that board

#### Scenario: Highest role wins
- **WHEN** a person is viewer on "Clients" and editor on "Acme" inside it
- **THEN** they are editor on the boards in "Acme" and viewer on the other boards in "Clients"

### Requirement: Direct membership comes first
A folder SHALL NOT change a membership that a person has on a board directly, neither its role nor its existence. When the board's owner adds directly a person who is a member through a folder, that person SHALL become a direct member with the role given, and stay a member when the folder share ends.

#### Scenario: Already a member
- **WHEN** a person is editor of "Roadmap" and the owner shares the folder holding it with them as viewer
- **THEN** they stay editor of "Roadmap"

#### Scenario: Added directly afterwards
- **WHEN** the owner adds directly as editor a person who is viewer of "Roadmap" through "Clients", and then removes them from "Clients"
- **THEN** they stay editor of "Roadmap"

### Requirement: What a shared folder looks like to the others
A person a folder is shared with SHALL see it in "All boards" at the top level, marked with its owner's name, with the folders inside it and the boards they are members of through it. They SHALL NOT be able to rename, move or delete it or the folders inside it, to create boards or folders in it, to file boards into it, or to file its boards elsewhere.

#### Scenario: Seeing the folder
- **WHEN** a person "Clients" is shared with opens "All boards"
- **THEN** "Clients" is shown as a folder tile that names its owner, and opening it shows its boards and the folder "Acme"

#### Scenario: Read only
- **WHEN** that person opens the menu of "Clients"
- **THEN** it offers only "Leave folder"
- **AND** inside "Clients" there is no "New board" and no "New folder"

#### Scenario: Shared with me
- **WHEN** that person opens "Shared with me"
- **THEN** the boards of "Clients" are listed with the other boards owned by others

### Requirement: Leaving a shared folder
A person a folder is shared with SHALL be able to leave it. They SHALL then no longer see the folder, and SHALL no longer be members of the boards they were members of only through it.

#### Scenario: Leaving
- **WHEN** a person activates "Leave folder" on "Clients" and confirms
- **THEN** "Clients" and its boards disappear from their overview
- **AND** a board they were also a direct member of stays

### Requirement: Members through a folder on the board
The members of a board SHALL include people who are members through a folder, marked with the folder's name. Their role and removal SHALL be changed on the folder: the board settings SHALL NOT offer a role control or "Remove" for them, and they SHALL NOT be able to leave the board alone. The board owner SHALL still be able to make one of them the owner, which makes them a direct member.

#### Scenario: Board settings
- **WHEN** the owner opens the settings of "Roadmap", which is shared through "Clients" with a viewer
- **THEN** the viewer is listed with "through folder Clients" and without a role control or "Remove"

#### Scenario: Removing on the board
- **WHEN** the owner asks the server to remove a member through a folder from the board
- **THEN** the request is refused and the person stays a member

#### Scenario: Board menu of a member through a folder
- **WHEN** a member through a folder opens the menu of the board
- **THEN** it offers neither "Move to folder" nor "Leave board"

### Requirement: Email to people a folder is shared with
When the owner shares a folder with a person and email delivery is configured, the system SHALL send that person one email naming the owner, the folder and the role, with a link to the folder. It SHALL send nothing for the boards that come with the folder, nothing to accounts whose address is not confirmed or that are disabled, and nothing when a role changes.

#### Scenario: Shared as a viewer
- **WHEN** Ada shares the folder "Workshops", which holds the board "Kickoff", with Grace as a viewer
- **THEN** Grace receives one email "Ada shared the folder "Workshops" with you" with a link to the folder, and no email about "Kickoff"

### Requirement: Invite links for a folder

The owner of a folder SHALL be able to create one invite link per role (editor or
viewer) for the folder, copy it and revoke it, in the folder's Share dialog. Creating a
link for a role that already has one SHALL return the existing link. Only the owner
SHALL see or change the links of a folder.

#### Scenario: Owner creates a viewer link

- **WHEN** the owner chooses "Create link for viewers" in the Share dialog of a folder
- **THEN** the dialog shows the link to copy and a button to revoke it

#### Scenario: Somebody else asks for the links

- **WHEN** a person who does not own the folder asks for its invite links
- **THEN** the request is refused

### Requirement: Joining a folder by link

A signed-in person who opens a folder link SHALL see the folder's name, its owner and
the role, and SHALL be able to join. Joining SHALL share the folder with them in the
link's role, with every board the owner owns in it, and SHALL open the folder. A role
they already have on the folder SHALL never be lowered. A revoked link SHALL be
reported as no longer valid; people who joined by it stay.

#### Scenario: Joining as a viewer

- **WHEN** a person opens a viewer link of a folder and joins
- **THEN** they are a viewer of the folder and of every board its owner owns in it

#### Scenario: Link does not lower a role

- **WHEN** an editor of a folder opens its viewer link and joins
- **THEN** they stay an editor

#### Scenario: Revoked link

- **WHEN** the owner revokes a link and somebody opens it afterwards
- **THEN** the join page says the link is no longer valid

### Requirement: Editors create in a shared folder

A person a folder is shared with as an editor, directly or through a folder around
it, SHALL be able to create boards and folders in it. What they create SHALL belong
to the owner of the folder and SHALL be shared like everything else in the folder.
Viewers SHALL NOT create anything in a shared folder.

#### Scenario: Editor creates a board

- **WHEN** Grace, an editor of Ada's shared folder "Clients", creates the board "Kickoff" in it
- **THEN** Ada owns "Kickoff", Grace is an editor of it through the folder and every viewer of the folder sees it

#### Scenario: Viewer is refused

- **WHEN** a viewer of the folder tries to create a board or folder in it
- **THEN** the request is refused

### Requirement: Editors arrange a shared folder

An editor of a shared folder SHALL be able to rename and move the folders inside it
and move its boards, to folders of the same owner they may organise. The folder that
was shared itself SHALL stay the owner's to rename, move, share and delete, and
nothing SHALL be moved out to the owner's top level. A board of the editor's own
SHALL NOT be filed into the folder of somebody else.

#### Scenario: Board moved inside the shared folder

- **WHEN** an editor moves a board of the shared folder into a folder inside it
- **THEN** the board lies there for the owner and for everybody the folder is shared with

#### Scenario: The shared folder itself

- **WHEN** an editor tries to rename the folder that was shared with them
- **THEN** the request is refused
