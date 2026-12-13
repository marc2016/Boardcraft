# access-tokens Specification

## Purpose

Personal access tokens let a person connect assistants that cannot sign in through OAuth to the MCP server, with a chosen scope and expiry, and end them at any time.

## Requirements

### Requirement: Creating an access token
A signed-in person SHALL be able to create an access token for assistants in the account settings, with a name of up to 60 characters, the scope "Read only" or "Read and edit", and an expiry of 30, 90 or 365 days or none, 90 days being preselected. The token SHALL be shown once, with a button to copy it, and SHALL NOT be shown again. A person SHALL have at most 20 tokens that are neither expired nor revoked.

#### Scenario: Creating a token
- **WHEN** Anna creates a token named "Claude Code" with "Read and edit"
- **THEN** the token is shown once, starting with `bct_`, and the list shows "Claude Code", "Read and edit" and the expiry date

#### Scenario: The 21st token
- **WHEN** a person with 20 live tokens creates another
- **THEN** it is refused with a message to revoke one first

### Requirement: Tokens are stored safely
The server SHALL store only a hash of each token, never the token itself.

#### Scenario: Reading the database
- **WHEN** somebody reads the table of tokens
- **THEN** no token can be taken from it

### Requirement: Seeing and revoking tokens
The account settings SHALL list the person's tokens with name, scope, creation date, expiry and last use, and SHALL offer to revoke each. A revoked token SHALL stop working at once.

#### Scenario: Revoking
- **WHEN** Anna revokes "Claude Code" while an assistant uses it
- **THEN** the next request of the assistant is answered with 401

### Requirement: Tokens end with the account's access
All tokens of an account SHALL stop working when the account is disabled or deleted, and SHALL be revoked whenever all sessions of the account are ended: when the person or an administrator signs the account out everywhere, or the password is reset.

#### Scenario: Signed out everywhere
- **WHEN** an administrator signs Anna out everywhere
- **THEN** Anna's tokens are revoked and her assistants get 401

### Requirement: Tokens only reach the MCP server
An access token SHALL be accepted only by the MCP endpoint and SHALL NOT sign anybody in to the rest of the API.

#### Scenario: Calling the API with a token
- **WHEN** a request to `/api/boards` carries a valid access token and no session
- **THEN** it is answered with 401

### Requirement: How to connect
The settings section for assistants SHALL show the MCP server's address with a button to copy it, a short guide for connecting a client with a token, and a warning that text on a board can try to steer an assistant. While the MCP server is switched off, the section SHALL say so.

#### Scenario: Copying the address
- **WHEN** a person opens the section and copies the address
- **THEN** the clipboard holds the app's address followed by `/mcp`
