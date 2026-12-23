## ADDED Requirements

### Requirement: Spinning wheels on request
For editors and owners the assistant SHALL be able to spin a wheel of fortune and to start it over, when the request asks for it, with the server picking as for a spin by hand. The panel SHALL show the spin as a step line, and the assistant SHALL say which entry was picked.

#### Scenario: Who starts
- **WHEN** Ada sends "spin the wheel to see who starts" and the board has a wheel with the team's names
- **THEN** the wheel turns for everybody, stops at one name, and the assistant names it

#### Scenario: No wheel yet
- **WHEN** Ada sends "pick one of Ada, Bob and Grace at random" on a board without a wheel
- **THEN** the assistant places a wheel with the three names and spins it
