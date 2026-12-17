# app-shell Specification

## Purpose

Defines the persistent frame around every page of the Boardcraft web app: the sidebar with the logo and the navigation, the settings page it leads to, and how the frame behaves on narrow screens and for keyboard users.

## Requirements

### Requirement: Every page is shown inside the shell
The web app SHALL show every page for signed-in users inside one frame: a sidebar on the left and the page's content beside it. Moving between pages SHALL replace only the content; the sidebar SHALL stay in place. The pages before sign-in are shown without this frame, and so is the board screen, which fills the window and leads back to the overview through its logo.

#### Scenario: Overview inside the shell
- **WHEN** a signed-in user opens the application root
- **THEN** the sidebar is shown on the left and the board overview beside it

#### Scenario: Moving between pages
- **WHEN** a signed-in user follows a navigation entry in the sidebar
- **THEN** the content area shows the chosen page and the sidebar remains, without a full page load

#### Scenario: Unknown address
- **WHEN** a signed-in user opens an address the web app does not know
- **THEN** the shell is shown with a "Page not found" message in the content area and a way back to the board overview

#### Scenario: Board screen
- **WHEN** a signed-in user opens a board
- **THEN** the board fills the window without the sidebar

#### Scenario: Board that cannot be shown
- **WHEN** a signed-in user opens the address of a board that does not exist for them
- **THEN** "Board not found" is shown inside the shell

### Requirement: Logo in the sidebar
The sidebar SHALL show the Boardcraft logo at its top: the mark, in which two stacked sticky notes form the letter B, together with the name "Boardcraft". Activating the logo SHALL lead to the start page.

#### Scenario: Logo is shown
- **WHEN** a user opens any page on a wide screen
- **THEN** the mark and the name "Boardcraft" are shown at the top of the sidebar

#### Scenario: Logo leads home
- **WHEN** a user on the settings page activates the logo
- **THEN** the start page is shown

### Requirement: Navigation entries
The sidebar SHALL list the web app's navigation entries, each with an icon and a label: the board views "All boards", "Recent", "Shared with me" and "Trash", then "Templates", then "Settings" and, only for administrators, "Administration". The entry of the page being shown SHALL be marked as the current one, both visibly and for assistive technology.

#### Scenario: Entries are listed
- **WHEN** a signed-in user who is not an administrator opens the web app
- **THEN** the sidebar lists "All boards", "Recent", "Shared with me", "Trash", "Templates" and "Settings", and no entry "Administration"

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

#### Scenario: Templates page
- **WHEN** a user is on the templates page
- **THEN** the entry "Templates" is marked as the current one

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
The web app SHALL identify itself in the browser tab with the Boardcraft mark as its icon and "Boardcraft" in its title. The icon SHALL use a lighter blue when the browser uses a dark scheme, so that it stays visible in a dark tab bar.

#### Scenario: Tab icon
- **WHEN** a user opens the web app in a browser tab
- **THEN** the tab shows the Boardcraft mark as its icon and a title containing "Boardcraft"

#### Scenario: Dark tab bar
- **WHEN** a user whose browser uses a dark scheme opens the web app
- **THEN** the tab icon is drawn in a lighter blue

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

### Requirement: Pages before sign-in
The pages for sign-in, registration, password reset and email confirmation SHALL be shown without the sidebar: on the drafting-board backdrop, a floating card in the centre with the Boardcraft logo above the form. They SHALL follow the appearance setting like every other surface. The sign-in page SHALL show the running version.

#### Scenario: Sign-in page
- **WHEN** a person who is not signed in opens the web app
- **THEN** the sign-in page shows the logo, a form for email address and password, and no sidebar
- **AND** it shows the version reported by the server

#### Scenario: Ways to sign in
- **WHEN** the sign-in page is shown
- **THEN** it offers signing in with a passkey if the browser supports passkeys, signing in through the OIDC provider if one is configured, and a link to register if registration is open

#### Scenario: Glass look
- **WHEN** the glass look is on and the sign-in page is shown
- **THEN** the card is translucent like the surfaces of the shell

### Requirement: Account in the sidebar
The sidebar SHALL show the signed-in account at its foot: an avatar with the initials and the display name. Activating it SHALL open a menu with an entry "Sign out".

#### Scenario: Account is shown
- **WHEN** a signed-in person opens any page inside the shell
- **THEN** the foot of the sidebar shows the person's display name and initials

#### Scenario: Signing out from the menu
- **WHEN** the person opens the account menu and activates "Sign out"
- **THEN** the session ends and the sign-in page is shown

#### Scenario: Keyboard
- **WHEN** a person moves to the account with the keyboard and opens the menu
- **THEN** "Sign out" can be reached and activated with the keyboard

### Requirement: Ways to register
When the browser supports passkeys, the registration page SHALL offer creating the account with a passkey as the first way, asking only for the email address and the name, and SHALL offer registering with a password as the other way. When the browser does not support passkeys, the page SHALL show only the form with a password.

#### Scenario: Browser with passkey support
- **WHEN** a person opens the registration page in a browser that supports passkeys
- **THEN** the page asks for the email address and the name and offers to create the account with a passkey
- **AND** it offers to register with a password instead

#### Scenario: Choosing a password instead
- **WHEN** the person chooses to register with a password
- **THEN** the page shows the field for the password, keeping the email address and the name already entered

#### Scenario: Browser without passkey support
- **WHEN** a person opens the registration page in a browser that does not support passkeys
- **THEN** the page shows the form with email address, name and password and does not mention passkeys

#### Scenario: Dialog cancelled
- **WHEN** the person starts creating the account with a passkey and closes the browser's dialog
- **THEN** the registration page stays open with the entered values, and says that no account was created

### Requirement: Removing the password in the settings
When the account has a password, the settings section "Password" SHALL offer to remove it, asking for the current password. After the password was removed, the section SHALL show that the account has no password and offer to set one. When the server refuses, the section SHALL show why.

#### Scenario: Offer to remove
- **WHEN** a person whose account has a password opens the settings page
- **THEN** the section "Password" offers to remove the password

#### Scenario: Password removed
- **WHEN** the person enters the current password and removes the password
- **THEN** the section says that the account has no password and offers "Set password"

#### Scenario: Removal refused
- **WHEN** the person tries to remove the password of an account without a passkey and without a connected OIDC provider
- **THEN** the section says that a passkey must be added first, and the password stays

#### Scenario: No password
- **WHEN** a person whose account has no password opens the settings page
- **THEN** the section "Password" does not offer to remove a password

### Requirement: Settings page on phones and tablets
The settings page SHALL fit a phone and a tablet in portrait and in landscape without the page scrolling sideways, its fields and buttons SHALL take at least 44 px in height on a device whose main pointer is coarse, and a focused field SHALL stay visible above the on-screen keyboard.

#### Scenario: Phone in portrait
- **WHEN** a user opens the settings page on a phone held upright
- **THEN** every section is shown in one column and nothing reaches beyond the window

#### Scenario: Typing a new password
- **WHEN** a user taps a password field near the bottom of the page on a phone
- **THEN** the page scrolls so that the field stays visible above the on-screen keyboard

### Requirement: Logo variants

The Boardcraft mark SHALL exist in three variants: in colour (the accent blue with a
lighter upper note, the default), in one solid colour, and in white for dark or coloured
backgrounds. The web app's logo SHALL offer all three, and the repository SHALL contain
each as an SVG file.

#### Scenario: Single colour

- **WHEN** the logo is shown in the single-colour variant
- **THEN** both notes are drawn solid in the colour of the surrounding text

#### Scenario: Dark background

- **WHEN** the logo is shown in the variant for dark backgrounds
- **THEN** the mark and the name are white

### Requirement: Page content lies on a pane
The content area beside the sidebar SHALL be one pane with the same surface as the sidebar: its background (opaque, or frosted with the glass look), border, rounding and shadow. The pane SHALL reach at least to the bottom of the window and grow with longer pages. The grid of the background SHALL stay visible around the sidebar and the pane. Tiles, cards and lists of a page SHALL lie on the pane. The board screen and the pages before sign-in SHALL be shown without the pane.

#### Scenario: Overview on a pane
- **WHEN** a signed-in user opens the board overview on a wide screen
- **THEN** the title, the buttons and the tiles lie on one pane beside the sidebar, and the grid shows only around them

#### Scenario: Short page
- **WHEN** a user opens a page whose content is shorter than the window, such as an empty trash
- **THEN** the pane still reaches down to the bottom edge of the sidebar

#### Scenario: Narrow screen
- **WHEN** a user opens the overview on a phone
- **THEN** the pane lies below the navigation bar and fills the width

#### Scenario: Board screen without a pane
- **WHEN** a user opens a board
- **THEN** the board fills the window and no pane is shown

### Requirement: Printable 3D logo

The repository SHALL contain a 3D model of the Boardcraft mark that can be printed in its
colours, generated from a source that follows the geometry of the SVG mark. Each printable
file SHALL hold the plate and the two notes as separate parts, so that a multi-colour
printer can print each part in its own filament.

#### Scenario: Multi-colour print

- **WHEN** a person opens a 3MF file of the logo in a slicer
- **THEN** it loads as one object with a plate, an upper note and a lower note as parts

#### Scenario: Regenerate

- **WHEN** the mark or a print setting changes and `docs/logo-3d/build.sh` runs
- **THEN** the STL and 3MF files are rebuilt from the OpenSCAD source
