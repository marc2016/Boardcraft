## ADDED Requirements

### Requirement: Pressures of a stroke
The server SHALL accept a stroke with a pressure for each of its points, each a number from 0 to 1, keep it and send it to everybody. It SHALL refuse a stroke whose pressures are not one number from 0 to 1 per point. A stroke without pressures SHALL stay valid.

#### Scenario: Stroke with pressures
- **WHEN** a client sends a stroke with three points and three pressures from 0 to 1
- **THEN** the server keeps the stroke with its pressures

#### Scenario: Wrong number of pressures
- **WHEN** a client sends a stroke with three points and two pressures
- **THEN** the server refuses the stroke and other elements are not disturbed
