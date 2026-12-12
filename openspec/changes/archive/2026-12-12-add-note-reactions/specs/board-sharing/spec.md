# Spec Delta

## MODIFIED Requirements

### Requirement: Roles
Every member of a board SHALL have exactly one role: owner, editor or viewer. A board has exactly one owner at any time: the user who created it, until ownership is transferred. The owner may do everything; editors may change the board; viewers may only look at it and react to its sticky notes. The owner's role cannot be changed through the role of a member, and the owner cannot be removed or leave.

#### Scenario: Creator is owner
- **WHEN** a user creates a board
- **THEN** the user is its only member, with the role owner

#### Scenario: Owner is fixed
- **WHEN** anyone tries to set the role of the owner to editor or viewer, to set a member's role to owner, or to remove the owner
- **THEN** the request is refused

#### Scenario: Viewer reacts
- **WHEN** a viewer opens a board
- **THEN** they can react to sticky notes and take their own reactions back, and they cannot change any element
