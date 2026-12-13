## ADDED Requirements

### Requirement: Switching guest links on and off
An administrator SHALL be able to switch guest links on and off for the instance. The setting SHALL survive a restart of the server part. Switching it off SHALL take every guest off every board within a few seconds and SHALL keep the links, so that switching it on again brings back the links that are neither revoked nor run out. The change SHALL be written to the log of administrator actions.

#### Scenario: Default
- **WHEN** a Boardcraft instance is set up
- **THEN** guest links are switched off, and owners are not offered to create them

#### Scenario: Switching on
- **WHEN** an administrator switches guest links on
- **THEN** owners can create guest links in the board settings

#### Scenario: Switching off with guests on boards
- **WHEN** an administrator switches guest links off while guests are on a board
- **THEN** the guests are taken off the board, and their links say they are no longer valid
