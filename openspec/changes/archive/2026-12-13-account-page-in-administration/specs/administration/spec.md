## ADDED Requirements

### Requirement: Page of an account
An administrator SHALL be able to open a page of every account from its name in the account list. The page SHALL show the account's name, address, roles, ways to sign in, whether the address is confirmed, when it was created, its last sign-in and its sessions. Somebody who is not an administrator SHALL get the page for an unknown address.

#### Scenario: Opening the page
- **WHEN** an administrator activates the name "Grace Hopper" in the account list
- **THEN** the page of Grace's account opens and shows her data

#### Scenario: Not an administrator
- **WHEN** a person without the administrator role opens the address of an account page
- **THEN** they see the page for an unknown address and the server refuses the data

### Requirement: Boards of an account
The page of an account SHALL list the boards the account owns with their names and counts only: elements, members, last change and whether the board is in the bin, without a link to the board or anything of its content.

#### Scenario: No content
- **WHEN** the page lists a board of the account
- **THEN** it shows the board's name and counts but no link to the board and nothing of what is on it

### Requirement: Recent sign-ins
The server SHALL keep the last 20 sign-ins of every account with their time, the way of signing in (password, passkey, single sign-on or registration) and a rough device of browser and system read from the user agent, and no IP address. The page of an account SHALL show them, newest first.

#### Scenario: A sign-in is shown
- **WHEN** Grace signs in with her password in Firefox on Linux and an administrator opens her page
- **THEN** the newest of her recent sign-ins reads the time, "Password" and "Firefox on Linux"

#### Scenario: Only the last 20
- **WHEN** an account signs in for the 21st time
- **THEN** its oldest recorded sign-in is dropped
