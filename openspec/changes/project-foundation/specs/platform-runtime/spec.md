# Spec Delta

## Purpose

Defines how the Boardcraft application starts, is configured, prepares its database, reports its health and delivers the web app to browsers.

## ADDED Requirements

### Requirement: Single deployable application
Boardcraft SHALL run as one process that serves both the HTTP API and the browser web app from the same origin, so that a single container is enough to operate the product.

#### Scenario: Web app and API share one origin
- **WHEN** the application is running and a browser requests `/`
- **THEN** the web app's start page is returned
- **AND** API endpoints under `/api/` are reachable on the same host and port

### Requirement: Client-side routes resolve to the web app
Requests for paths that are not API, health or static asset paths SHALL return the web app's entry page so that deep links handled by the web app work on reload.

#### Scenario: Deep link reload
- **WHEN** a browser requests `/b/some-board-id` directly
- **THEN** the response is the web app's entry page with status 200

#### Scenario: Unknown API path is not masked
- **WHEN** a client requests an API path under `/api/` that does not exist
- **THEN** the response has status 404 and is not the web app's entry page

### Requirement: Configuration via environment
All deployment-specific settings (database connection, HTTP port, public base URL) SHALL be configurable through environment variables, with no rebuild of the image required.

#### Scenario: Database configured by environment
- **WHEN** the application starts with database URL, user and password provided as environment variables
- **THEN** it connects to that database

#### Scenario: Missing required database configuration
- **WHEN** the application starts without a reachable database configuration
- **THEN** it fails to start and logs an error naming the missing or failing setting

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

### Requirement: Start page
The web app SHALL show a Boardcraft start page that identifies the product, so that a running deployment can be verified in a browser.

#### Scenario: Start page renders
- **WHEN** a user opens the application root in a browser
- **THEN** a page titled "Boardcraft" is displayed without errors
