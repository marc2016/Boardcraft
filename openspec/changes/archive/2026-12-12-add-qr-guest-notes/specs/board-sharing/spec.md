## MODIFIED Requirements

### Requirement: Access requires membership
The server SHALL answer requests about a board only for its members. For everyone else it SHALL answer as if the board did not exist. Administrators of the instance have no access to boards they are not a member of. The only exception SHALL be the link of an open note inbox: through it, anybody, signed in or not, SHALL be able to read the board's name and the inbox label and to add notes to that inbox, and nothing else about the board.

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
