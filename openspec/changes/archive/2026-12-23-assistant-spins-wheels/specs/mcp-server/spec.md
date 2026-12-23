## ADDED Requirements

### Requirement: Spinning a wheel over MCP
The tool `spin_wheel` SHALL spin a wheel of fortune as its button does, with the scope `boards:write` and the role editor, and SHALL name the entry the server picked. A spin while the wheel still turns or without entries left SHALL fail saying which; `startOver` SHALL bring back the entries taken out.

#### Scenario: A spin
- **WHEN** an assistant calls `spin_wheel` for a wheel with Ada, Bob and Grace while Ada has the board open
- **THEN** the result names one of them, and Ada's tab gets the same spin

#### Scenario: Still turning
- **WHEN** an assistant calls `spin_wheel` again one second later
- **THEN** the call fails saying that the wheel is still turning
