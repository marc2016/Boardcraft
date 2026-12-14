## MODIFIED Requirements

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

## ADDED Requirements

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
