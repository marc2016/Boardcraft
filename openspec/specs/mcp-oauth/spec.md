# mcp-oauth Specification

## Purpose

Boardcraft is its own OAuth 2.1 authorization server for MCP clients such as Claude, so that a person connects an assistant by signing in as usual and agreeing on a consent page.

## Requirements

### Requirement: Discovery
An MCP request without a valid token SHALL be answered with 401 and a `WWW-Authenticate: Bearer` header naming the Protected Resource Metadata (RFC 9728), whose `resource` is the MCP endpoint's address and whose authorization server is Boardcraft itself. Boardcraft's Authorization Server Metadata (RFC 8414) SHALL list its endpoints, PKCE with S256 only, public clients, Client ID Metadata Documents and the scopes `boards:read` and `boards:write`.

#### Scenario: A client finds the sign-in
- **WHEN** a client calls `/mcp` without a token and follows the `resource_metadata` address
- **THEN** it finds Boardcraft's issuer and from its metadata the authorization, token and registration endpoints

### Requirement: Client registration
Boardcraft SHALL accept a `client_id` that is an `https` address of a Client ID Metadata Document and SHALL fetch it only from public addresses, over https, without following redirects, with a time and size limit. It SHALL also accept Dynamic Client Registration (RFC 7591) of public clients. Redirect addresses SHALL be `https` addresses or loopback `http` addresses; any other SHALL be refused.

#### Scenario: Claude registers
- **WHEN** a client registers with the redirect address `https://claude.ai/api/mcp/auth_callback`
- **THEN** it gets a client id and the method `none` for the token endpoint

#### Scenario: A custom scheme
- **WHEN** a client registers with the redirect address `myapp://callback`
- **THEN** the registration is refused

#### Scenario: A metadata document on an internal address
- **WHEN** a client id points to a host that resolves to `10.0.0.5`
- **THEN** Boardcraft does not fetch it and refuses the authorization

### Requirement: Authorization with consent
The authorization endpoint SHALL check the client and redirect address before anything else and SHALL show an error instead of redirecting when either is wrong. It SHALL require the authorization code flow with PKCE (S256) and SHALL lead the person through the usual sign-in to a consent page. Allowing SHALL return a code that can be used once within 5 minutes, with `state` and `iss`; denying SHALL return `access_denied`.

#### Scenario: Allowing
- **WHEN** Anna, signed out, starts connecting Claude, signs in with her passkey and allows
- **THEN** Claude is sent back with a code and is connected with Anna's rights

#### Scenario: Denying
- **WHEN** Anna denies on the consent page
- **THEN** the client is sent back with `error=access_denied` and gets no token

#### Scenario: A wrong redirect address
- **WHEN** an authorization request names a redirect address the client did not register
- **THEN** Boardcraft shows an error and does not redirect

### Requirement: Consent page
The consent page SHALL name the client, say whether its name is checked (metadata document) or self-declared (registered), show the host it returns to and what it may do, and offer Allow and Deny.

#### Scenario: A registered client
- **WHEN** a registered client named "Claude" asks for access
- **THEN** the page shows "Claude" as a self-declared name, the host `claude.ai` and both scopes as sentences

### Requirement: Tokens
The token endpoint SHALL exchange a code only together with the matching PKCE verifier, client and redirect address, and only once; a second use SHALL revoke what the first issued. It SHALL issue access tokens valid for one hour, bound to the MCP endpoint, and refresh tokens that rotate on each use. A refresh token used after it was rotated SHALL end the whole connection. Only hashes of tokens SHALL be stored. Tokens SHALL be revocable through a revocation endpoint (RFC 7009).

#### Scenario: Wrong verifier
- **WHEN** a client exchanges a code with a wrong `code_verifier`
- **THEN** the token endpoint answers `invalid_grant`

#### Scenario: Refreshing
- **WHEN** a client refreshes with its refresh token
- **THEN** it gets a new access token and a new refresh token, and the old refresh token no longer works

#### Scenario: A stolen refresh token
- **WHEN** an old, already rotated refresh token is presented
- **THEN** the answer is `invalid_grant` and the connection's current tokens stop working too

### Requirement: Scope
An access token SHALL never grant more than the person's role on a board. A tool call that needs `boards:write` with a token without it SHALL be answered with 403 and `error="insufficient_scope"`.

#### Scenario: Read-only connection
- **WHEN** a client connected with only `boards:read` calls `create_elements`
- **THEN** the answer is 403 with `insufficient_scope`

### Requirement: Connected apps
The account settings SHALL list the apps connected through OAuth with name, scopes, when connected and last used, and SHALL offer to disconnect each. Disconnecting SHALL end its tokens at once. Connections SHALL end like personal access tokens when the account is disabled, deleted or signed out everywhere, and after 90 days without use.

#### Scenario: Disconnecting Claude
- **WHEN** Anna disconnects Claude in the settings
- **THEN** Claude's next request is answered with 401 and its refresh token no longer works
