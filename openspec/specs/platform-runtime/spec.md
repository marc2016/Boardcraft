# platform-runtime Specification

## Purpose

Defines how the Boardcraft application starts, is configured, prepares its database, reports its health and version, and delivers the web app to browsers.

## Requirements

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
All deployment-specific settings SHALL be configurable through environment variables, with no rebuild of an image required: the database connection and the HTTP port of the server part, the address of the server part used by the frontend part, the public address of the instance, and the optional OIDC provider and email delivery. OIDC and email delivery SHALL be off unless configured, and a setting given with an empty value SHALL count as not given.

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

#### Scenario: Nothing optional configured
- **WHEN** the server part starts with neither an OIDC provider nor email delivery configured
- **THEN** it starts, and reports to the web app that neither is available

#### Scenario: OIDC provider configured by environment
- **WHEN** the server part starts with the issuer address, client ID and client secret of an OIDC provider
- **THEN** it reports to the web app that signing in through the provider is available, under the configured display name

#### Scenario: Incomplete OIDC configuration
- **WHEN** the server part starts with some but not all of issuer address, client ID and client secret
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error naming the missing settings

#### Scenario: OIDC provider not reachable at start
- **WHEN** the server part starts with a complete OIDC configuration while the provider is not reachable
- **THEN** it starts, and the other ways to sign in work

#### Scenario: Email delivery configured by environment
- **WHEN** the server part starts with the host of an SMTP server and a sender address
- **THEN** it sends its messages through that server and reports to the web app that email delivery is available

#### Scenario: Incomplete email configuration
- **WHEN** the server part starts with an SMTP host but without a sender address
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error naming the missing setting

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

### Requirement: Version reporting
The application SHALL report its product name and the version and source commit it was built from through `GET /api/info`, so that operators can tell which build is running.

#### Scenario: Release build
- **WHEN** an application built from the Git tag `v1.2.3` receives `GET /api/info`
- **THEN** the response has status 200 and reports name `Boardcraft`, version `1.2.3` and the commit it was built from

#### Scenario: Local development build
- **WHEN** an application built locally without release information receives `GET /api/info`
- **THEN** the response has status 200 and reports a version that is clearly marked as a development build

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

### Requirement: Public address of the instance
The server part SHALL know the address under which people reach the instance from a setting, and SHALL use it, not the address of an incoming request, for the links it puts into emails, for passkeys and for the return address it gives to the OIDC provider. Without the setting, the address of the local development setup SHALL apply.

#### Scenario: Links in emails
- **WHEN** the public address is set to `https://boards.example.com` and Boardcraft sends a password reset message
- **THEN** the link in the message starts with `https://boards.example.com/`, whatever host name the request for it carried

#### Scenario: Invalid public address
- **WHEN** the server part starts with a public address that is not an `http` or `https` address, or that contains a path
- **THEN** it exits with a non-zero status without serving requests
- **AND** it logs an error naming the setting

### Requirement: Client address behind forwarding parts
The server part SHALL take the address of the client from the forwarding information that the frontend part and a reverse proxy in front of it add to a request, and SHALL trust that information only from addresses in private networks unless configured otherwise. It SHALL use the client address to limit failed sign-ins.

#### Scenario: Request through the frontend part
- **WHEN** a browser's request reaches the server part through the frontend part
- **THEN** the server part treats the browser's address, not the frontend part's, as the client address

#### Scenario: Forwarding information from an untrusted sender
- **WHEN** a request reaches the server part directly from a public address and claims to be forwarded for another address
- **THEN** the server part treats the sender's own address as the client address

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
