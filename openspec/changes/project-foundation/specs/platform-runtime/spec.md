# Spec Delta

## Purpose

Defines how the Boardcraft application starts, is configured, prepares its database, reports its health and version, and delivers the web app to browsers.

## ADDED Requirements

### Requirement: Single deployable application
Boardcraft SHALL run as one process that serves both the HTTP API and the browser web app from the same origin, so that a single container is enough to operate the product.

#### Scenario: Web app and API share one origin
- **WHEN** the application is running and a browser requests `/`
- **THEN** the web app's start page is returned
- **AND** API endpoints under `/api/` are reachable on the same host and port

### Requirement: Client-side routes resolve to the web app
Requests for paths that are not API, health or static file paths SHALL return the web app's entry page so that deep links handled by the web app work on reload.

#### Scenario: Deep link reload
- **WHEN** a browser requests `/b/some-board-id` directly
- **THEN** the response is the web app's entry page with status 200

#### Scenario: Unknown API path is not masked
- **WHEN** a client requests an API path under `/api/` that does not exist
- **THEN** the response has status 404 and is not the web app's entry page

#### Scenario: Missing static file is not masked
- **WHEN** a browser requests a static file that does not exist, such as `/assets/missing.js`
- **THEN** the response has status 404 and is not the web app's entry page

### Requirement: Web app updates reach browsers
The application SHALL serve the web app so that browsers pick up a new version after a deployment without manual cache clearing, while unchanged versioned files stay cacheable.

#### Scenario: Entry page is revalidated
- **WHEN** a browser requests the web app's entry page
- **THEN** the response instructs the browser to revalidate it before reuse

#### Scenario: Versioned assets are cached long-term
- **WHEN** a browser requests a content-hashed asset under `/assets/`
- **THEN** the response allows caching it for at least one year as immutable

### Requirement: Configuration via environment
All deployment-specific settings (database connection, HTTP port) SHALL be configurable through environment variables, with no rebuild of the image required.

#### Scenario: Database configured by environment
- **WHEN** the application starts with database URL, user and password provided as environment variables
- **THEN** it connects to that database

#### Scenario: Port configured by environment
- **WHEN** the application starts with a different HTTP port provided as an environment variable
- **THEN** it serves requests on that port

#### Scenario: Database not configured or not reachable
- **WHEN** the application starts and cannot connect to a database with the provided configuration
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error identifying the database connection as the cause

### Requirement: Automatic database migration
On startup the application SHALL bring the database schema to the version it requires before accepting requests, and SHALL refuse to start if the migration fails.

#### Scenario: Fresh database
- **WHEN** the application starts against an empty PostgreSQL database
- **THEN** the schema is created and the application starts serving requests

#### Scenario: Already migrated database
- **WHEN** the application restarts against a database that is already at the current schema version
- **THEN** no migration is applied again and the application starts normally

#### Scenario: Failing migration
- **WHEN** a migration fails during startup
- **THEN** the application does not start serving requests and logs the failure

### Requirement: Health reporting
The application SHALL expose an unauthenticated health endpoint reporting whether it is able to serve requests, including database reachability, without exposing internal details.

#### Scenario: Healthy application
- **WHEN** the application is running and the database is reachable and `/actuator/health` is requested
- **THEN** the response has status 200 and reports status `UP`

#### Scenario: Database unavailable
- **WHEN** the database becomes unreachable and `/actuator/health` is requested
- **THEN** the response has status 503 and reports status `DOWN`

#### Scenario: No internal details leaked
- **WHEN** an unauthenticated client requests the health endpoint
- **THEN** the response contains no connection strings, credentials or component details

### Requirement: Version reporting
The application SHALL report its product name and the version and source commit it was built from through `GET /api/info`, so that operators can tell which build is running.

#### Scenario: Release build
- **WHEN** an application built from the Git tag `v1.2.3` receives `GET /api/info`
- **THEN** the response has status 200 and reports name `Boardcraft`, version `1.2.3` and the commit it was built from

#### Scenario: Local development build
- **WHEN** an application built locally without release information receives `GET /api/info`
- **THEN** the response has status 200 and reports a version that is clearly marked as a development build

### Requirement: Start page
The web app SHALL show a Boardcraft start page that identifies the product and the running version, so that a deployment can be verified in a browser.

#### Scenario: Start page renders
- **WHEN** a user opens the application root in a browser
- **THEN** a page titled "Boardcraft" is displayed without errors
- **AND** it shows the version reported by the application

#### Scenario: Backend not reachable
- **WHEN** the start page cannot load the version information
- **THEN** it still renders and shows that the server is not reachable
