# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Start page
The web app SHALL identify the product and the running version, so that a deployment can be verified in a browser: on the sign-in page for a person who is not signed in, and on the start page for a signed-in user.

#### Scenario: Sign-in page shows the version
- **WHEN** a person who is not signed in opens the application root in a browser
- **THEN** the sign-in page of Boardcraft is displayed without errors
- **AND** it shows the version reported by the application

#### Scenario: Start page renders
- **WHEN** a signed-in user opens the application root in a browser
- **THEN** a page titled "Boardcraft" is displayed without errors
- **AND** it shows the version reported by the application

#### Scenario: Backend not reachable
- **WHEN** the web app cannot reach the server
- **THEN** it still renders and shows that the server is not reachable
