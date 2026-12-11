# Spec Delta

## REMOVED Requirements

### Requirement: Single deployable application
**Reason**: The web app and the server are built, published and run as two separate containers. One process no longer serves both.

**Migration**: Run the frontend container and the server container together and send browsers to the frontend container. The requirement "Web app and server run as separate parts behind one origin" replaces this one; the single origin for web app and API is kept.

## ADDED Requirements

### Requirement: Web app and server run as separate parts behind one origin
Boardcraft SHALL consist of a frontend part that delivers the browser web app and a server part that provides the HTTP API, each running as a container of its own. Browsers SHALL reach both through the origin of the frontend part, which forwards API requests to the server part, so that the web app and the API share one origin.

#### Scenario: Web app and API share one origin
- **WHEN** both parts are running and a browser requests `/` from the frontend part
- **THEN** the web app's start page is returned
- **AND** API endpoints under `/api/` are reachable on the same host and port and are answered by the server part

#### Scenario: Server part does not deliver the web app
- **WHEN** a client requests `/` or a path handled by the web app, such as `/settings`, directly from the server part
- **THEN** the response has status 404

#### Scenario: Web app is delivered while the server part is down
- **WHEN** the server part is not reachable and a browser requests `/` from the frontend part
- **THEN** the web app's entry page is returned with status 200

#### Scenario: API request while the server part is down
- **WHEN** the server part is not reachable and a client requests a path under `/api/` from the frontend part
- **THEN** the response has a gateway error status (502 or 504) and is not the web app's entry page

#### Scenario: Server health endpoint is not exposed through the frontend part
- **WHEN** a client requests `/actuator/health` from the frontend part
- **THEN** the response has status 404 and is not the web app's entry page

## MODIFIED Requirements

### Requirement: Configuration via environment
All deployment-specific settings (the database connection and the HTTP port of the server part, and the address of the server part used by the frontend part) SHALL be configurable through environment variables, with no rebuild of an image required.

#### Scenario: Database configured by environment
- **WHEN** the server part starts with database URL, user and password provided as environment variables
- **THEN** it connects to that database

#### Scenario: Port configured by environment
- **WHEN** the server part starts with a different HTTP port provided as an environment variable
- **THEN** it serves requests on that port

#### Scenario: Database not configured or not reachable
- **WHEN** the server part starts and cannot connect to a database with the provided configuration
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error identifying the database connection as the cause

#### Scenario: Server address configured by environment
- **WHEN** the frontend part starts with the address of the server part provided as an environment variable
- **THEN** it forwards requests under `/api/` to that address

#### Scenario: Server address not configured
- **WHEN** the frontend part starts without the address of the server part
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error naming the missing setting

#### Scenario: Server part not yet reachable at start
- **WHEN** the frontend part starts with a configured server address that is not reachable yet
- **THEN** it starts and delivers the web app
- **AND** it forwards API requests to the server part once that becomes reachable, without a restart

### Requirement: Health reporting
The server part SHALL expose an unauthenticated health endpoint reporting whether it is able to serve requests, including database reachability, without exposing internal details. The frontend part SHALL expose an unauthenticated health endpoint of its own reporting whether it is able to deliver the web app, independent of the state of the server part.

#### Scenario: Healthy application
- **WHEN** the server part is running and the database is reachable and `/actuator/health` is requested from it
- **THEN** the response has status 200 and reports status `UP`

#### Scenario: Database unavailable
- **WHEN** the database becomes unreachable and `/actuator/health` is requested from the server part
- **THEN** the response has status 503 and reports status `DOWN`

#### Scenario: No internal details leaked
- **WHEN** an unauthenticated client requests the health endpoint of the server part
- **THEN** the response contains no connection strings, credentials or component details

#### Scenario: Healthy frontend part
- **WHEN** the frontend part is running and `/healthz` is requested from it
- **THEN** the response has status 200

#### Scenario: Frontend health does not depend on the server part
- **WHEN** the server part is not reachable and `/healthz` is requested from the frontend part
- **THEN** the response has status 200
