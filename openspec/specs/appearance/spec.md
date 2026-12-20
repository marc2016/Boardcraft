# appearance Specification

## Purpose

Defines how Boardcraft looks and what a user can choose about it: the colour scheme, the drafting-board backdrop, the glass look and its setting, the motion of buttons, and where the assets for all of this come from.

## Requirements

### Requirement: Drafting-board backdrop
Every page of the web app SHALL show a drafting-board backdrop behind its content: a fine line grid with stronger major lines on a light ground. The board screen is the exception: it shows the background of the board, which is the same grid moving and zooming with the board, or a plain white surface.

#### Scenario: Backdrop behind a page
- **WHEN** a user opens any page of the web app other than a board
- **THEN** the drafting-board grid is visible in the areas not covered by a surface

#### Scenario: Backdrop does not disturb reading
- **WHEN** text is placed directly on the backdrop
- **THEN** the text meets a contrast ratio of at least 4.5:1 against the backdrop including its lines

#### Scenario: Background of a board
- **WHEN** a user opens a board whose background is the grid and moves or zooms the view
- **THEN** the grid moves and zooms with the elements

### Requirement: Glass look
When the glass look is on, the floating surfaces of the web app (such as the sidebar, cards and toolbars) SHALL be translucent so that the backdrop behind them shows through softened. When it is off, the same surfaces SHALL be opaque. Layout, content and available functions SHALL be the same in both states.

#### Scenario: Glass look on
- **WHEN** the glass look is on and a surface lies over the backdrop
- **THEN** the backdrop's grid is visible through the surface, softened

#### Scenario: Glass look off
- **WHEN** the glass look is off
- **THEN** the surfaces are opaque and the backdrop is visible only around them

#### Scenario: Same content in both states
- **WHEN** a user switches the glass look on or off
- **THEN** no element appears, disappears or moves; only the look of the surfaces changes

### Requirement: Text stays readable on glass
Text and icons on a surface SHALL meet a contrast ratio of at least 4.5:1 against the surface as it appears over the backdrop, whether the glass look is on or off.

#### Scenario: Secondary text on a glass surface
- **WHEN** the glass look is on and a surface shows secondary text such as a description
- **THEN** the text meets a contrast ratio of at least 4.5:1 against the surface over the backdrop

### Requirement: Glass where the browser cannot blur
If the browser cannot render the softening of what lies behind a surface, the web app SHALL still show surfaces on which text is readable, with the same contrast guarantee.

#### Scenario: Browser without backdrop blur
- **WHEN** the glass look is on in a browser that does not support blurring what lies behind an element
- **THEN** the surfaces are shown more opaque and their text meets a contrast ratio of at least 4.5:1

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

### Requirement: Reduced transparency overrides the choice
When the operating system or browser asks for reduced transparency, the glass look SHALL be off regardless of the stored choice, and the setting SHALL say that the system preference is in effect. The stored choice SHALL be left unchanged.

#### Scenario: System asks for reduced transparency
- **WHEN** a user whose stored choice is on opens the web app while the system asks for reduced transparency
- **THEN** the surfaces are opaque
- **AND** the appearance setting states that the system preference keeps the glass look off

#### Scenario: Preference is lifted
- **WHEN** the system stops asking for reduced transparency
- **THEN** the glass look returns to the stored choice

### Requirement: Buttons respond with playful motion
Buttons SHALL respond to the pointer with small, quick motion: a button lifts slightly and its icon tilts while the pointer is over it, gives way while it is pressed, and pops into place when it becomes the selected one of a group. The motion SHALL NOT delay the action the button triggers.

#### Scenario: Pointer over a button
- **WHEN** a user moves a mouse pointer over an enabled button
- **THEN** the button lifts slightly and, if it has an icon, the icon tilts

#### Scenario: Pressing a button
- **WHEN** a user presses an enabled button
- **THEN** the button visibly gives way while pressed and its action runs without waiting for the motion to finish

#### Scenario: Becoming selected
- **WHEN** a button becomes the selected one of a group, such as the current navigation entry
- **THEN** it pops into its selected look

#### Scenario: Disabled button
- **WHEN** a user moves the pointer over or presses a disabled button
- **THEN** the button does not move

#### Scenario: Touch input
- **WHEN** a user taps a button on a touch screen
- **THEN** the button gives way while touched and does not stay in the lifted state afterwards

### Requirement: Reduced motion is respected
When the operating system or browser asks for reduced motion, buttons SHALL change state without movement. Hover, pressed and selected states SHALL remain distinguishable by colour.

#### Scenario: System asks for reduced motion
- **WHEN** a user whose system asks for reduced motion moves the pointer over, presses or selects a button
- **THEN** the button does not move, tilt or pop
- **AND** its hover, pressed and selected states are still visibly different

### Requirement: Appearance assets come from the application itself
The web app SHALL load its typeface, icons, logo and every other asset of its appearance from its own origin. It SHALL NOT contact third-party services for them.

#### Scenario: No third-party requests
- **WHEN** a user opens the web app and visits each of its pages
- **THEN** the browser makes no request to any origin other than the application's own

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
