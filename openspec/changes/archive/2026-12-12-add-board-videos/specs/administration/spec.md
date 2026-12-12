## ADDED Requirements

### Requirement: Switching videos on and off
An administrator SHALL be able to switch videos from YouTube and Vimeo off and on for the instance. The setting SHALL survive a restart of the server part and SHALL reach open boards when they are next opened.

#### Scenario: Default
- **WHEN** a Boardcraft instance is set up
- **THEN** videos are switched on

#### Scenario: Switching off
- **WHEN** an administrator switches videos off
- **THEN** editors are no longer offered to add videos, and videos on boards show only their preview picture

#### Scenario: Switching on again
- **WHEN** an administrator switches videos on again
- **THEN** editors can add videos and play the ones on boards
