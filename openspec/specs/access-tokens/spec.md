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
An access token SHALL be accepted only by the MCP endpoint and the public API under `/api/v1`, and SHALL NOT sign anybody in to the rest of the API.

#### Scenario: Calling the API with a token
- **WHEN** a request to `/api/boards` carries a valid access token and no session
- **THEN** it is answered with 401

#### Scenario: Calling the public API with a token
- **WHEN** a request to `/api/v1/boards` carries a valid access token
- **THEN** it is answered with the boards the token reaches

### Requirement: How to connect
The settings section for assistants SHALL show the MCP server's address with a button to copy it, a short guide for connecting a client with a token, and a warning that text on a board can try to steer an assistant. While the MCP server is switched off, the section SHALL say so.

#### Scenario: Copying the address
- **WHEN** a person opens the section and copies the address
- **THEN** the clipboard holds the app's address followed by `/mcp`

### Requirement: Tokens for one board
A person with access to a board SHALL be able to create a token for that board alone in the board's sharing dialog, with a name, the scope "Read only" or, for editors and owners, "Read and edit", and the same expiries as other tokens. A board token SHALL reach only its board, over the public API and the MCP server, and SHALL count towards the person's 20 live tokens. It SHALL stop working when the board is deleted, and SHALL never allow more than the person's current role on the board.

#### Scenario: A token for the retro board
- **WHEN** Anna creates the token "Import" for the board "Retro" with "Read and edit"
- **THEN** a script with it can add notes to "Retro" and gets 404 for every other board of Anna

#### Scenario: Losing access
- **WHEN** the owner removes Anna from "Retro"
- **THEN** the next request with Anna's "Import" token is answered with 404

### Requirement: Owners see a board's tokens
The sharing dialog SHALL show the owners of a board every token for it, with name, person, scope, expiry and last use, and SHALL let them revoke each. Other people SHALL see only their own tokens for the board.

#### Scenario: Revoking someone else's token
- **WHEN** the owner of "Retro" revokes Anna's token "Import"
- **THEN** Anna's script gets 401 on its next request

### Requirement: Board of a token in the settings
The list of tokens in the account settings SHALL show, for each token, whether it is for the whole account or for one board, naming the board.

#### Scenario: Two kinds of token
- **WHEN** Anna has an account token "Claude Code" and a board token "Import"
- **THEN** the list shows "All boards" for the first and "Retro" for the second
