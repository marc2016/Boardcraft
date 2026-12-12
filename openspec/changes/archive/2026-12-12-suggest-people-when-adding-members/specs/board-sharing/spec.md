## ADDED Requirements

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
