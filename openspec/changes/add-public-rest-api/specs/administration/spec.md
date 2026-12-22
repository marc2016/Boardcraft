## ADDED Requirements

### Requirement: Switching the public API
The administration SHALL have a switch "Public API", on by default, next to the switch for assistants. Switching it off SHALL make every address under `/api/v1` answer 404 at once, without revoking tokens.

#### Scenario: Default
- **WHEN** an administrator opens the administration of a new server
- **THEN** "Public API" is on
