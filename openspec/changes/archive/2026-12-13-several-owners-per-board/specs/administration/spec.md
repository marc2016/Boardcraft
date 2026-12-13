## MODIFIED Requirements

### Requirement: Deleting an account
An administrator SHALL be able to delete another account. The account, its ways to sign in, its sessions, its folders and its memberships SHALL be removed. When the account owns boards alone, the administrator SHALL choose whether to become the owner of these boards or to delete them for good; without that choice nothing SHALL be deleted. What the person drew on other people's boards SHALL stay.

#### Scenario: Account without boards
- **WHEN** an administrator deletes an account that owns no board
- **THEN** the account is gone from the list, and nobody can sign in with it

#### Scenario: Taking over the boards
- **WHEN** an administrator deletes an account and chooses to take over its boards
- **THEN** the administrator is the owner of every board the account owned, the other members keep their roles, and boards that were in the account's trash are in the administrator's trash

#### Scenario: Deleting the boards
- **WHEN** an administrator deletes an account and chooses to delete its boards
- **THEN** these boards no longer exist for any of their members

#### Scenario: No choice made
- **WHEN** a request deletes an account that owns boards without saying what happens to them
- **THEN** the request is refused and nothing changes

#### Scenario: Member of other boards
- **WHEN** an administrator deletes an account that is a member of somebody else's board
- **THEN** the person is no longer listed as a member, and the elements the person made are still on the board

#### Scenario: Dialog
- **WHEN** an administrator chooses "Delete account…" for an account that owns boards
- **THEN** a dialog names the account and the number of its boards and offers "Take over the boards" and "Delete the boards", with "Take over the boards" chosen

## ADDED Requirements

### Requirement: Co-owned boards of a deleted account
When an administrator deletes an account, each board the account owns together with another owner SHALL stay with the other owners, whichever choice was made for the boards the account owns alone. Such boards SHALL NOT count as boards the account owns alone.

#### Scenario: Co-owned board
- **WHEN** an administrator deletes an account that owns a board together with another owner, and chooses to delete its boards
- **THEN** that board still exists, and the other owner is its only owner
