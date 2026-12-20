## MODIFIED Requirements

### Requirement: Appearance setting with two states
The web app SHALL offer one setting for the glass look with two states, on and off, and, while it is on, a strength from 0 % to 100 % in steps of 10 % that sets how translucent the surfaces are. A higher strength SHALL make the floating surfaces more translucent and soften what lies behind them more. Changing either SHALL take effect immediately, without reloading the page. The strength SHALL NOT change the denser surfaces that open over the page, such as dialogs.

#### Scenario: Switching glass off
- **WHEN** a user with the glass look on switches the setting off
- **THEN** all surfaces become opaque at once, without a page reload

#### Scenario: Switching glass on
- **WHEN** a user with the glass look off switches the setting on
- **THEN** all surfaces become translucent at once, without a page reload

#### Scenario: Stronger glass
- **WHEN** a user with the glass look on moves the strength slider to a higher value
- **THEN** the floating surfaces become more translucent at once, without a page reload

#### Scenario: Strength while glass is off
- **WHEN** the glass look is off, or the system asks for reduced transparency
- **THEN** the strength slider is shown but cannot be changed

#### Scenario: Readable at every strength
- **WHEN** the glass look is on at any strength
- **THEN** text and icons on the surfaces meet a contrast ratio of at least 4.5:1

### Requirement: Glass is on by default
For a visitor who has not chosen a state, the glass look SHALL be on, at a strength of 50 %.

#### Scenario: First visit
- **WHEN** a user opens the web app in a browser in which no appearance choice has been stored
- **THEN** the glass look is on, the setting shows it as on, and the strength slider shows 50 %

### Requirement: Appearance choice is kept per device
The chosen state and strength SHALL be kept in the browser they were made in and applied on later visits in that browser. They SHALL NOT be sent to or stored on the server.

#### Scenario: Choice survives a reload
- **WHEN** a user switches the glass look off and reloads the page
- **THEN** the glass look is still off, from the first moment the page is shown

#### Scenario: Strength survives a reload
- **WHEN** a user sets the strength to 80 % and reloads the page
- **THEN** the surfaces show the glass look at 80 % from the first moment the page is shown

#### Scenario: Another browser is unaffected
- **WHEN** a user who switched the glass look off opens the web app in a different browser or on a different device
- **THEN** the glass look there is in its default state

#### Scenario: Browser storage is unavailable
- **WHEN** the browser refuses to store the choice
- **THEN** the web app still works, the setting can still be switched, and the choice lasts until the page is closed or reloaded
