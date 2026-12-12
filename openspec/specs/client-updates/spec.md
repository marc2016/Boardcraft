# client-updates Specification

## Purpose

Makes sure that people who keep the web app open learn when a newer build of Boardcraft is deployed, and can switch to it with one button without losing work.

## Requirements

### Requirement: Web app detects a newer deployed build
A running web app SHALL compare its own build with the build the frontend part currently delivers. It SHALL check when it starts, at least every ten minutes while the tab is visible, when the tab becomes visible again and when a board's live connection is restored. Builds differ when their version or their commit differs.

#### Scenario: New build deployed while the app is open
- **GIVEN** a browser runs the web app of build `1.2.3` (commit A)
- **WHEN** the operator deploys build `1.2.4` and the web app checks again
- **THEN** the web app detects that a newer build is available

#### Scenario: Same version, new commit
- **GIVEN** a browser runs the web app of version `edge` with commit A
- **WHEN** a build of version `edge` with commit B is deployed and the web app checks again
- **THEN** the web app detects that a newer build is available

#### Scenario: Tab comes back to the foreground
- **GIVEN** the web app's tab was hidden while a new build was deployed
- **WHEN** the person switches back to the tab
- **THEN** the web app checks at once and does not wait for the next periodic check

#### Scenario: Nothing deployed
- **WHEN** the web app checks and the delivered build equals its own
- **THEN** it shows no update notice

#### Scenario: Check fails
- **WHEN** the build information cannot be fetched, for example because the network is down
- **THEN** the web app shows no update notice and no error, and tries again at the next occasion

#### Scenario: Development build
- **WHEN** the web app runs as a development build
- **THEN** it does not check for newer builds

### Requirement: Update notice
When a newer build is detected, the web app SHALL show a notice that an update is available, with a button that loads it. The notice SHALL appear on every page, boards included. It SHALL NOT cover the toolbar or the content of a board, and screen readers SHALL announce it without moving the focus.

#### Scenario: Notice on the overview
- **WHEN** a newer build is detected while a signed-in person is on the overview
- **THEN** a notice says that a new version of Boardcraft is available and offers the button **Reload now**

#### Scenario: Notice on a board
- **WHEN** a newer build is detected while a person works on a board
- **THEN** the same notice appears without covering the board's toolbar or the elements
- **AND** the keyboard focus stays where it was

#### Scenario: Notice before sign-in
- **WHEN** a newer build is detected while the sign-in page is open
- **THEN** the notice appears there as well

### Requirement: Loading the new build
The button SHALL load the new build by reloading the web app at its current address. On a board, it SHALL wait until the person's changes have reached the server, and show that it is waiting. The web app SHALL NOT reload on its own.

#### Scenario: Reload from the overview
- **WHEN** the person presses **Reload now** on the overview
- **THEN** the page is reloaded at the same address and runs the new build

#### Scenario: Reload with changes still on their way
- **GIVEN** a person on a board has just moved a note, and the change has not yet been confirmed by the server
- **WHEN** they press **Reload now**
- **THEN** the button shows that it is saving, and the page reloads once the change is confirmed
- **AND** after the reload the board shows the note at its new place

#### Scenario: Reload while the board is offline
- **GIVEN** the board's live connection is lost and changes are waiting to be sent
- **WHEN** the person presses **Reload now**
- **THEN** the web app does not reload, and the notice says that the changes are not saved yet and the page reloads once the connection is back

#### Scenario: No reload without the button
- **WHEN** a newer build is detected and the person does not press the button
- **THEN** the web app keeps running the build it has

### Requirement: Closing the notice
The person SHALL be able to close the update notice. A closed notice SHALL stay hidden for the build it announced and SHALL appear again when a build different from that one is detected.

#### Scenario: Closed notice stays closed
- **GIVEN** the notice announced build `1.2.4` and the person closed it
- **WHEN** the web app checks again and the deployed build is still `1.2.4`
- **THEN** the notice stays hidden

#### Scenario: Another build after closing
- **GIVEN** the person closed the notice for build `1.2.4`
- **WHEN** build `1.2.5` is deployed and detected
- **THEN** the notice appears again
