## ADDED Requirements

### Requirement: Switching assistants on and off
The administration SHALL offer administrators a switch "Assistants (MCP)" for the whole instance, next to the switch for board history, showing its current state; it SHALL be on for a new instance. Changing it SHALL be logged. What the switch does is defined by the `mcp-server` capability.

#### Scenario: Switching off
- **WHEN** an administrator switches assistants off
- **THEN** the switch shows it as off, also after reloading the page, and the log shows who switched it

#### Scenario: Not an administrator
- **WHEN** a user who is not an administrator sends a request to change the switch
- **THEN** the request is refused and the setting does not change
