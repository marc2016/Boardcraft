## ADDED Requirements

### Requirement: Deleting the own account
A signed-in person SHALL be able to delete the own account from the settings, after typing the account's email address to confirm. The account, its ways to sign in, its sessions, its folders and its memberships SHALL be removed, and what the person drew on other boards SHALL stay. Before deleting, the web app SHALL say how many owned boards will be handed over and how many deleted.

#### Scenario: Deleting
- **WHEN** a person opens "Delete account…" in the settings, types the own email address and confirms
- **THEN** the account is gone, every session of it has ended, and the web app shows the sign-in page with the note that the account was deleted

#### Scenario: Wrong confirmation
- **WHEN** a request deletes the own account with an email address that is not the account's
- **THEN** the request is refused and nothing changes

### Requirement: Owned boards of a deleted own account
When a person deletes the own account, each board the person owns that is not in the trash and has other members SHALL get a new owner: the editor who was added first, otherwise the viewer who was added first. Every other board the person owns SHALL be deleted for good.

#### Scenario: Shared board
- **WHEN** a person who owns a board with an editor and a viewer deletes the own account
- **THEN** the editor is the owner of that board and the viewer keeps the role

#### Scenario: Board of one's own
- **WHEN** a person who owns a board without other members deletes the own account
- **THEN** that board no longer exists

#### Scenario: Board in the trash
- **WHEN** a person deletes the own account while a shared board of theirs is in the trash
- **THEN** that board is deleted for good

### Requirement: The last administrator cannot delete the own account
An administrator SHALL be able to delete the own account only while another administrator exists who is not disabled.

#### Scenario: Last administrator
- **WHEN** the only administrator opens "Delete account…"
- **THEN** the dialog explains that another administrator is needed first and offers no way to delete, and a request to delete is refused
