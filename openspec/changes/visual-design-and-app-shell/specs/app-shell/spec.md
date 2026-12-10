# Spec Delta

## Purpose

Defines the persistent frame around every page of the Boardcraft web app: the sidebar with the logo and the navigation, the settings page it leads to, and how the frame behaves on narrow screens and for keyboard users.

## ADDED Requirements

### Requirement: Every page is shown inside the shell
The web app SHALL show every page inside one frame: a sidebar on the left and the page's content beside it. Moving between pages SHALL replace only the content; the sidebar SHALL stay in place.

#### Scenario: Start page inside the shell
- **WHEN** a user opens the application root
- **THEN** the sidebar is shown on the left and the start page, with the product name and the running version, is shown beside it

#### Scenario: Moving between pages
- **WHEN** a user follows a navigation entry in the sidebar
- **THEN** the content area shows the chosen page and the sidebar remains, without a full page load

#### Scenario: Unknown address
- **WHEN** a user opens an address the web app does not know
- **THEN** the shell is shown with a "Page not found" message in the content area and a way back to the start page

### Requirement: Logo in the sidebar
The sidebar SHALL show the Boardcraft logo at its top: the mark, in which two stacked sticky notes form the letter B, together with the name "Boardcraft". Activating the logo SHALL lead to the start page.

#### Scenario: Logo is shown
- **WHEN** a user opens any page on a wide screen
- **THEN** the mark and the name "Boardcraft" are shown at the top of the sidebar

#### Scenario: Logo leads home
- **WHEN** a user on the settings page activates the logo
- **THEN** the start page is shown

### Requirement: Navigation entries
The sidebar SHALL list the web app's navigation entries, each with an icon and a label. In this capability's first version the entries are the start page and "Settings". The entry of the page being shown SHALL be marked as the current one, both visibly and for assistive technology.

#### Scenario: Entries are listed
- **WHEN** a user opens the web app
- **THEN** the sidebar lists an entry for the start page and an entry "Settings"

#### Scenario: Current entry is marked
- **WHEN** a user is on the settings page
- **THEN** the "Settings" entry is shown as selected and announced as the current page
- **AND** the start page entry is not

### Requirement: Settings page
The web app SHALL provide a settings page at an address of its own, reachable from the "Settings" entry. It SHALL contain a section "Appearance" with the control for the glass look.

#### Scenario: Opening the settings
- **WHEN** a user activates the "Settings" entry
- **THEN** the settings page is shown with a section "Appearance" that contains the control for the glass look

#### Scenario: Settings address opened directly
- **WHEN** a user opens or reloads the settings page's address directly
- **THEN** the settings page is shown inside the shell

#### Scenario: Control reflects the current state
- **WHEN** a user opens the settings page
- **THEN** the control shows whether the glass look is currently on or off

### Requirement: Shell on narrow screens
On a narrow screen the sidebar SHALL NOT take up space permanently. It SHALL be hidden until the user opens it with a clearly labelled control, SHALL cover the content while open, and SHALL close when the user chooses an entry or dismisses it.

#### Scenario: Narrow screen shows the content first
- **WHEN** a user opens the web app on a screen as narrow as a phone
- **THEN** the page's content uses the full width and a control to open the navigation is shown

#### Scenario: Opening and using the navigation
- **WHEN** the user activates that control and then chooses "Settings"
- **THEN** the sidebar opens over the content, and after the choice it closes and the settings page is shown

#### Scenario: Dismissing the navigation
- **WHEN** the sidebar is open on a narrow screen and the user dismisses it
- **THEN** the sidebar closes and the page shown before is still there

### Requirement: Shell is usable with a keyboard
All controls of the shell SHALL be reachable and operable with a keyboard alone, with a visible focus indicator. The sidebar's navigation SHALL be exposed to assistive technology as navigation, and the page's content as the main content.

#### Scenario: Keyboard navigation
- **WHEN** a user moves through the page with the Tab key
- **THEN** focus reaches the logo, each navigation entry and the controls of the page's content, and the focused element is visibly marked

#### Scenario: Activating an entry with the keyboard
- **WHEN** a navigation entry has focus and the user presses Enter
- **THEN** the entry's page is shown

### Requirement: Browser tab shows the Boardcraft logo
The web app SHALL identify itself in the browser tab with the Boardcraft mark as its icon and "Boardcraft" in its title.

#### Scenario: Tab icon
- **WHEN** a user opens the web app in a browser tab
- **THEN** the tab shows the Boardcraft mark as its icon and a title containing "Boardcraft"
