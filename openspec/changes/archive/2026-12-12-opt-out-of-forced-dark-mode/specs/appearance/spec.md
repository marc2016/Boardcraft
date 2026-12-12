## MODIFIED Requirements

### Requirement: Light colour scheme
The web app SHALL present one light colour scheme. It SHALL NOT switch to a dark scheme on its own, whatever colour scheme the operating system or browser prefers. It SHALL declare that it supports only the light scheme, so that a browser that darkens pages by force leaves it light.

#### Scenario: System prefers dark
- **WHEN** a user whose operating system prefers a dark colour scheme opens the web app
- **THEN** the web app is shown in its light colour scheme

#### Scenario: Browser darkens pages by force
- **WHEN** a user whose browser darkens web pages by force opens a board and selects a sticky note
- **THEN** the board, its floating bars and the selection bar stay in the light colour scheme, before, while and after the note is selected
