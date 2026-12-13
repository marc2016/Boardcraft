## ADDED Requirements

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
