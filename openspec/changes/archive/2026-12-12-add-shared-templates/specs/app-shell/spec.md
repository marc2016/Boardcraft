# Spec Delta

## MODIFIED Requirements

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
