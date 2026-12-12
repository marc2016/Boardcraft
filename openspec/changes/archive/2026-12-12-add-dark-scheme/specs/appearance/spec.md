## REMOVED Requirements

### Requirement: Light colour scheme
**Reason**: Replaced by a choice of colour scheme with light as the default.
**Migration**: Users who choose nothing keep the light scheme.

## ADDED Requirements

### Requirement: Choice of colour scheme
The web app SHALL offer a colour scheme setting with three choices: Light, Dark and Match the system. Light SHALL be the default. Match the system SHALL follow the scheme the operating system or browser prefers, and change with it while the page is open.

#### Scenario: Default is light
- **WHEN** a user whose operating system prefers a dark colour scheme opens the web app without having chosen a scheme
- **THEN** the web app is shown in its light colour scheme

#### Scenario: Choosing dark
- **WHEN** a user chooses Dark in the settings
- **THEN** the web app is shown in its dark colour scheme at once, without a reload

#### Scenario: Following the system
- **WHEN** a user has chosen Match the system and the system switches from dark to light
- **THEN** the web app switches to its light colour scheme

### Requirement: Colour scheme kept per device
The chosen colour scheme SHALL be kept in the browser it was made in, applied before the page is first shown, and SHALL NOT be sent to the server.

#### Scenario: Choice survives a reload
- **WHEN** a user who chose Dark reloads the page
- **THEN** the page is dark from the first moment it is shown

### Requirement: Boards stay light paper
In either scheme the board, board thumbnails and template previews SHALL keep their light paper colours. The floating bars around a board SHALL follow the chosen scheme.

#### Scenario: Board in the dark scheme
- **WHEN** a user with the dark scheme opens a board
- **THEN** the board background is light and the toolbar and other islands are dark

### Requirement: Forced darkening is declined
The web app SHALL declare only the scheme it shows, so that a browser that darkens pages by force leaves it as it is.

#### Scenario: Browser darkens pages by force
- **WHEN** a user whose browser darkens web pages by force opens a board in the light scheme and selects a sticky note
- **THEN** the board, its floating bars and the selection bar stay in the light colour scheme
