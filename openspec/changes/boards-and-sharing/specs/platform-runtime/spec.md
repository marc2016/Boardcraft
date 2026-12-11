# Spec Delta

## ADDED Requirements

### Requirement: Version is shown in the web app
The web app SHALL identify the product and the running version, so that a deployment can be verified in a browser: on the sign-in page for a person who is not signed in, and on the settings page for a signed-in user.

#### Scenario: Sign-in page shows the version
- **WHEN** a person who is not signed in opens the application root in a browser
- **THEN** the sign-in page of Boardcraft is displayed without errors
- **AND** it shows the version reported by the application

#### Scenario: Settings page shows the version
- **WHEN** a signed-in user opens the settings page
- **THEN** it shows the product name and the version reported by the application

#### Scenario: Backend not reachable
- **WHEN** the web app cannot reach the server
- **THEN** it still renders and shows that the server is not reachable

## REMOVED Requirements

### Requirement: Start page
**Reason**: The application root shows the board overview once boards exist; a page whose only purpose is to show the product name and version is no longer the entry page.
**Migration**: The version is shown on the sign-in page and in the section "About" of the settings page, see "Version is shown in the web app".
