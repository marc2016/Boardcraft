# Spec Delta

## MODIFIED Requirements

### Requirement: Pages require a signed-in user
The web app SHALL show its pages only to a signed-in user. A person who is not signed in and opens any other address SHALL be led to the sign-in page, and after signing in or registering SHALL arrive at the address originally opened. The pages needed before signing in (sign-in, registration, password reset and email confirmation) SHALL be reachable without an account.

#### Scenario: Opening a page without being signed in
- **WHEN** a person who is not signed in opens the settings page's address
- **THEN** the sign-in page is shown instead

#### Scenario: Returning to the requested page
- **WHEN** that person then signs in
- **THEN** the settings page is shown

#### Scenario: Returning after registering
- **WHEN** a person who is not signed in opens an address, goes on to the registration page and registers
- **THEN** the address originally opened is shown

#### Scenario: Signed-in person opens the sign-in page
- **WHEN** a signed-in person opens the address of the sign-in page or the registration page
- **THEN** the board overview is shown

#### Scenario: Session ended elsewhere
- **WHEN** a person's session has ended and the web app receives the answer that the user is not signed in
- **THEN** the sign-in page is shown

#### Scenario: Server not reachable
- **WHEN** the web app cannot find out whether the person is signed in because the server is not reachable
- **THEN** it says that the server is not reachable and offers to try again

### Requirement: Every page is shown inside the shell
The web app SHALL show every page for signed-in users inside one frame: a sidebar on the left and the page's content beside it. Moving between pages SHALL replace only the content; the sidebar SHALL stay in place. The pages before sign-in are shown without this frame.

#### Scenario: Overview inside the shell
- **WHEN** a signed-in user opens the application root
- **THEN** the sidebar is shown on the left and the board overview beside it

#### Scenario: Moving between pages
- **WHEN** a signed-in user follows a navigation entry in the sidebar
- **THEN** the content area shows the chosen page and the sidebar remains, without a full page load

#### Scenario: Unknown address
- **WHEN** a signed-in user opens an address the web app does not know
- **THEN** the shell is shown with a "Page not found" message in the content area and a way back to the board overview

### Requirement: Navigation entries
The sidebar SHALL list the web app's navigation entries, each with an icon and a label: the board views "All boards", "Recent", "Shared with me" and "Trash", then "Settings" and, only for administrators, "Administration". The entry of the page being shown SHALL be marked as the current one, both visibly and for assistive technology.

#### Scenario: Entries are listed
- **WHEN** a signed-in user who is not an administrator opens the web app
- **THEN** the sidebar lists "All boards", "Recent", "Shared with me", "Trash" and "Settings", and no entry "Administration"

#### Scenario: Entries for an administrator
- **WHEN** an administrator opens the web app
- **THEN** the sidebar additionally lists an entry "Administration"

#### Scenario: Current entry is marked
- **WHEN** a user is on the settings page
- **THEN** the "Settings" entry is shown as selected and announced as the current page
- **AND** the entry "All boards" is not

#### Scenario: Inside a folder
- **WHEN** a user has opened a folder
- **THEN** the entry "All boards" is marked as the current one

### Requirement: Settings page
The web app SHALL provide a settings page at an address of its own, reachable from the "Settings" entry. It SHALL contain the sections "Profile" (display name and email address), "Password", "Passkeys" and "Appearance" with the control for the glass look, a section for the OIDC provider when one is configured, and a section "About" with the product name and the running version.

#### Scenario: Opening the settings
- **WHEN** a user activates the "Settings" entry
- **THEN** the settings page is shown with the sections "Profile", "Password", "Passkeys", "Appearance" and "About"
- **AND** the section "Appearance" contains the control for the glass look

#### Scenario: Settings address opened directly
- **WHEN** a signed-in user opens or reloads the settings page's address directly
- **THEN** the settings page is shown inside the shell

#### Scenario: Control reflects the current state
- **WHEN** a user opens the settings page
- **THEN** the control shows whether the glass look is currently on or off

#### Scenario: OIDC provider configured
- **WHEN** an OIDC provider is configured and a user opens the settings page
- **THEN** a section shows whether the provider is connected to the account and offers to connect or disconnect it

#### Scenario: OIDC provider not configured
- **WHEN** no OIDC provider is configured
- **THEN** the settings page has no section for it

#### Scenario: Version
- **WHEN** a user opens the settings page
- **THEN** the section "About" shows "Boardcraft" and the version reported by the server
