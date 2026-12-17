## ADDED Requirements

### Requirement: Sections of the administration
The administration SHALL be split into the sections Overview (the server cockpit), Accounts, Settings (registration, size of new sticky notes, videos, board history), Features (assistants, guest links, import from Miro) and Log. A row of tabs under the heading SHALL lead to each section and mark the current one. Each section SHALL have its own address: `/admin` for the overview and `/admin/accounts`, `/admin/settings`, `/admin/features` and `/admin/log` for the others.

#### Scenario: Opening the administration
- **WHEN** an administrator opens `/admin`
- **THEN** the overview with the server cockpit is shown and its tab is marked as current

#### Scenario: Changing the section
- **WHEN** an administrator chooses the tab "Accounts"
- **THEN** the address becomes `/admin/accounts` and only the accounts are shown

#### Scenario: Address of a section
- **WHEN** an administrator opens `/admin/settings` directly or reloads it
- **THEN** the settings section is shown

#### Scenario: Unknown section
- **WHEN** an administrator opens an address under `/admin/` that names no section or account
- **THEN** the "Page not found" message is shown

#### Scenario: Back from an account
- **WHEN** an administrator leaves the page of one account through its back link
- **THEN** the accounts section is shown

#### Scenario: Tabs on a phone
- **WHEN** the tabs do not fit the width of the screen
- **THEN** they scroll sideways and the page itself does not

### Requirement: Administration uses the full width
The administration and the page of one account SHALL use the whole width beside the sidebar instead of a narrow column. Where there is room, the cards of the settings and features sections SHALL stand in two columns.

#### Scenario: Wide screen
- **WHEN** an administrator opens the accounts on a wide screen
- **THEN** the table of accounts spans the width of the page
