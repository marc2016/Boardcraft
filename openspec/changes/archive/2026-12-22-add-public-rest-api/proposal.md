# A public REST API with OpenAPI and Swagger

Issue: #409

## Why

Boardcraft has no public API. The endpoints under `/api/...` serve only the web app:
they need a browser session and a CSRF token, and the content of a board travels over
the board socket, not over REST. From outside, only the MCP server reaches boards, and
that speaks to assistants, not to scripts, automations or other tools. Marc wants to
fill boards from outside and read their content, with an OpenAPI description and a
Swagger page, and with access that holds for the whole account or for one board.

## What Changes

- A new, versioned REST API under `/api/v1`: list and create boards, read a board with
  its elements, search elements, and create, change and delete elements one by one or
  up to 200 at once. Changes are live for everyone who has the board open, and follow
  the same rules as the MCP server: the person's role, locks, limits.
- An OpenAPI 3.1 description at `/api/v1/openapi.json` and a Swagger UI at
  `/api/v1/docs`, where a person can paste a token and try every call.
- Access only by bearer token (Marc chose tokens over user name and password). The
  personal tokens of the account settings (`bct_…`) work for the API too, and the
  access tokens of OAuth grants (`bca_…`) as well.
- A token can now be limited to one board. Board tokens are made in the board's
  sharing dialog; they see and change only that board, never more than the person's
  role there. Owners of a board see and can revoke every token for it.
- The administrator switch for assistants gets a sibling: "Public API" on or off.

## Capabilities

### New Capabilities

- `public-api`: the REST API under `/api/v1`, its description and Swagger UI, errors,
  limits and the administrator switch.

### Modified Capabilities

- `access-tokens`: tokens limited to one board, made in the board's sharing dialog;
  tokens reach the public API as well as the MCP server.
- `mcp-server`: a board token on the MCP server sees only its board.
- `administration`: a switch for the public API.

## Impact

- Backend: new package `app.boardcraft.publicapi` (controllers, DTOs, a security filter
  chain for `/api/v1/**`), sharing the logic of `app.boardcraft.mcp.BoardTools`;
  `springdoc-openapi-starter-webmvc-ui` (3.x, for Spring Boot 4) as a new dependency;
  migration adding `board_id` to `access_tokens`; a new instance setting.
- Frontend: the token list in the account settings shows the board of a token; the
  sharing dialog of a board gets a section "API tokens"; the admin page gets the switch;
  nginx passes `/api/v1/docs` and its assets through. New texts in all eight languages.
- Website and README: the API is named next to the MCP server.
- No change to the app's own `/api/...` endpoints.
