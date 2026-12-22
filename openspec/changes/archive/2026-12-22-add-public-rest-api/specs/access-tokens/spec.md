## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Tokens only reach the MCP server
An access token SHALL be accepted only by the MCP endpoint and the public API under `/api/v1`, and SHALL NOT sign anybody in to the rest of the API.

#### Scenario: Calling the API with a token
- **WHEN** a request to `/api/boards` carries a valid access token and no session
- **THEN** it is answered with 401

#### Scenario: Calling the public API with a token
- **WHEN** a request to `/api/v1/boards` carries a valid access token
- **THEN** it is answered with the boards the token reaches
