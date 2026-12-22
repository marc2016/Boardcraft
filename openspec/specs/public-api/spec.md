# public-api Specification

## Purpose

The public REST API lets scripts and other tools read and fill boards with a token, for a whole account or one board, described with OpenAPI and tried out on a Swagger page.

## Requirements

### Requirement: A versioned REST API
The server SHALL offer a REST API under `/api/v1` that accepts only bearer tokens, uses no session cookie or CSRF token, and answers in JSON. A request without a valid token SHALL be answered with 401.

#### Scenario: Calling with a token
- **WHEN** a script calls `GET /api/v1/me` with Anna's personal token
- **THEN** it gets Anna's name, the token's name, its scopes and its expiry

#### Scenario: Calling without a token
- **WHEN** a script calls `GET /api/v1/boards` with a session cookie and no token
- **THEN** it is answered with 401

### Requirement: Reading boards and content
The API SHALL list the boards a token reaches, a page of up to 100 at a time, and SHALL return a board's elements a page of up to 1,000 at a time, each with its kind, text, position, size, rotation, colour and the other fields of its kind, filtered by kind, area, text and time of last change if asked.

#### Scenario: Reading the notes of a board
- **WHEN** a script calls `GET /api/v1/boards/{id}/elements?kind=note` on a board with 30 notes and 5 shapes
- **THEN** it gets the 30 notes with their text and colour, and no shapes

#### Scenario: Changed since
- **WHEN** a script asks for elements with `changedSince` set to the `until` of its last call
- **THEN** it gets only the elements changed after that time

### Requirement: Filling boards
With the scope `boards:write`, the API SHALL create, change and delete elements one by one or up to 200 in one request, all or nothing, with the same defaults as new elements in the app. Every change SHALL appear at once for everyone who has the board open, and SHALL count as made by the token's person.

#### Scenario: Adding notes
- **WHEN** a script posts three notes with texts to a board Bob has open
- **THEN** the three notes appear on Bob's screen without reloading

#### Scenario: A read-only token
- **WHEN** a script with a token of scope `boards:read` posts a note
- **THEN** it is answered with 403 and nothing changes

#### Scenario: One bad element
- **WHEN** a script posts 10 elements and one has an unknown field
- **THEN** it is answered with 400 naming that element and field, and none is created

### Requirement: The person's rights and locks
The API SHALL never allow more than the token's person may do on a board: a viewer SHALL only read, a board the person cannot open SHALL be answered with 404, and changes to locked elements SHALL be refused with 409 and the code `locked`.

#### Scenario: Viewer
- **WHEN** a script with Anna's read-and-edit token changes a board on which Anna is a viewer
- **THEN** it is answered with 403

### Requirement: Description and Swagger
The server SHALL describe the API as OpenAPI 3.1 at `/api/v1/openapi.json`, with the schemas of new and changed elements, one operation for every other board tool of the MCP server, and SHALL offer a Swagger UI at `/api/v1/docs` in which a person can enter a token and try every call. Both SHALL be readable without a token and SHALL describe only the public API.

#### Scenario: Trying a call
- **WHEN** Anna opens `/api/v1/docs`, enters her token and runs "List boards"
- **THEN** she sees her boards as the API returns them

### Requirement: The other board tools
The API SHALL offer every tool of the MCP server that the resources do not cover, such as mind maps, tables, timers and locking, as `POST /api/v1/tools/{name}` with the tool's arguments as its body, under the same rights, scopes and board limits.

#### Scenario: Locking an element
- **WHEN** a script posts the board and the id of a note to `/api/v1/tools/lock_elements` with `locked` true
- **THEN** the note is locked for everybody, and a later change to it is answered with 409 and the code `locked`

### Requirement: Errors and limits
Errors SHALL be answered as `application/problem+json` with a stable `code`. The API SHALL share the limits of the MCP server per token, 120 calls and 2,000 changed elements per minute and bodies up to 1 MB, and SHALL answer a call over the limit with 429 and `Retry-After`.

#### Scenario: Too many calls
- **WHEN** a script makes its 121st call within a minute
- **THEN** it gets 429 with `Retry-After`, and nothing changes

### Requirement: Switching the API off
An administrator SHALL be able to switch the public API off; while it is off, every address under `/api/v1` SHALL be answered with 404.

#### Scenario: Switched off
- **WHEN** the administrator switches the public API off and a script calls `GET /api/v1/boards`
- **THEN** it gets 404
