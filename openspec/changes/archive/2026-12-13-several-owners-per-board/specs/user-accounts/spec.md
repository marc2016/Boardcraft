## MODIFIED Requirements

### Requirement: Owned boards of a deleted own account
When a person deletes the own account, each board the person owns together with another owner SHALL stay with the other owners. Each board the person owns alone that is not in the trash and has other members SHALL get a new owner: the editor who was added first, otherwise the viewer who was added first. Every other board the person owns SHALL be deleted for good.

#### Scenario: Shared board
- **WHEN** a person who owns a board with an editor and a viewer deletes the own account
- **THEN** the editor is the owner of that board and the viewer keeps the role

#### Scenario: Co-owned board
- **WHEN** a person who owns a board together with another owner deletes the own account
- **THEN** the board stays, the other owner is its only owner, and the other members keep their roles

#### Scenario: Board of one's own
- **WHEN** a person who owns a board without other members deletes the own account
- **THEN** that board no longer exists

#### Scenario: Board in the trash
- **WHEN** a person deletes the own account while a shared board of theirs is in the trash
- **THEN** that board is deleted for good
