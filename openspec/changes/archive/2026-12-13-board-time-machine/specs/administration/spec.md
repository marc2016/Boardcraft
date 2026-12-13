## ADDED Requirements

### Requirement: Switching board history on and off
The administration SHALL offer administrators a switch for board history of the whole instance, next to the switch for registration, showing its current state. What the switch does is defined by the `board-history` capability.

#### Scenario: Switching off
- **WHEN** an administrator switches board history off in the administration
- **THEN** the switch shows it as off, also after reloading the page

#### Scenario: Not an administrator
- **WHEN** a user who is not an administrator sends a request to change the switch
- **THEN** the request is refused and the setting does not change
