# Spec Delta

## ADDED Requirements

### Requirement: Frontend part reports its build
The frontend part SHALL deliver the version and the commit of the web app it contains at `GET /version.json`, as JSON with the fields `version` and `commit`. Browsers SHALL be told to revalidate the response before reusing it, so that it always describes the build that is deployed now. The response SHALL NOT depend on the server part.

#### Scenario: Release build
- **WHEN** a frontend part built from the Git tag `v1.2.3` at commit A receives `GET /version.json`
- **THEN** the response has status 200 and reports version `1.2.3` and commit A
- **AND** it instructs the browser to revalidate it before reuse

#### Scenario: Server part down
- **WHEN** the server part is not reachable and `/version.json` is requested from the frontend part
- **THEN** the response has status 200 and reports the frontend part's build

#### Scenario: Local development build
- **WHEN** the web app is built locally without release information
- **THEN** `/version.json` reports a version that is clearly marked as a development build

## MODIFIED Requirements

### Requirement: Version is shown in the web app
The web app SHALL identify the product and the running version, so that a deployment can be verified in a browser: on the sign-in page for a person who is not signed in, and on the settings page for a signed-in user. When the version of the running web app differs from the version the server reports, both places SHALL show both versions and mark the difference.

#### Scenario: Sign-in page shows the version
- **WHEN** a person who is not signed in opens the application root in a browser
- **THEN** the sign-in page of Boardcraft is displayed without errors
- **AND** it shows the version reported by the application

#### Scenario: Settings page shows the version
- **WHEN** a signed-in user opens the settings page
- **THEN** it shows the product name and the version reported by the application

#### Scenario: Web app and server versions differ
- **GIVEN** the running web app is version `1.2.3` and the server reports version `1.2.4`
- **WHEN** a person opens the sign-in page or a signed-in user opens the settings page
- **THEN** it shows the web app's version `1.2.3` and the server's version `1.2.4` separately
- **AND** it says that the two versions differ

#### Scenario: Versions agree
- **WHEN** the running web app and the server report the same version
- **THEN** the page shows that one version, as before

#### Scenario: Backend not reachable
- **WHEN** the web app cannot reach the server
- **THEN** it still renders and shows that the server is not reachable
