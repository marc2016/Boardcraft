# Design

## Context

The MCP server (#142, #144) already does almost everything an outside API needs:
`BoardTools` lists, reads and searches boards, creates, changes and deletes elements
through `BoardRooms.apply` (live for every open tab, checked by `LockCheck` and the
person's role), counts calls and elements per token in `RateWindows`, and
`AccessTokens` knows personal tokens (`bct_`) and OAuth access tokens (`bca_`) with the
scopes `boards:read` and `boards:write`. What is missing is a REST surface with a
description, and tokens that are limited to one board. The app's own `/api/...`
endpoints stay as they are: they are made for the web app, change with it, and use the
session cookie and CSRF.

## Goals / Non-Goals

**Goals:** a stable, documented REST API for scripts and tools; one board or the whole
account per token; the same rules as in the app and over MCP.

**Non-Goals:** sign-in with user name and password (Marc chose tokens only);
webhooks or a stream of changes (polling with `changedSince` is enough for a start; a
stream can follow in its own issue); managing members, folders, guest links or
templates over the API; images and videos as uploads (only by address, as over MCP).

## Decisions

- **Own path and version: `/api/v1`.** Anything under it is the public contract and
  changes only compatibly; a breaking change becomes `/api/v2`. It has its own
  `SecurityFilterChain` (ordered before the app's): bearer token only, no session, no
  cookie, no CSRF, `Cache-Control: no-store`. CORS allows any origin without
  credentials, so that a page elsewhere can call it with a token.
- **One logic for MCP and REST.** The controllers translate REST into the calls of
  `BoardTools` (split where needed into methods that take typed values instead of
  MCP arguments), so that rights, locks, limits, defaults of new elements and the live
  broadcast are the same. Changes are broadcast like those over MCP, marked as made by
  the person through a token, so that the app can show the token's name later.
- **Resources.**
  - `GET /api/v1/me`: the person, the token's name, scopes, board (if any), expiry.
  - `GET /api/v1/boards` (paged, `cursor`, `limit` up to 100), `POST /api/v1/boards`.
  - `GET /api/v1/boards/{boardId}`: name, role, updated, element count.
  - `GET /api/v1/boards/{boardId}/elements`: paged, up to 1,000 per page, filters
    `type`, `area` (x,y,w,h), `q` (text), `changedSince`.
  - `POST /api/v1/boards/{boardId}/elements`: one element or a list of up to 200.
  - `GET|PATCH|DELETE /api/v1/boards/{boardId}/elements/{elementId}`; `PATCH` and
    `DELETE` on the collection for up to 200 at once (`ids` for delete). Batch changes
    are all or nothing, as on the board socket.
  - `POST /api/v1/tools/{name}`: every other tool of the MCP server (mind maps,
    tables, to-do lists, timers, dot voting, grouping, tidying up …) with the same
    arguments, so that the API can do what an assistant can. Each tool is its own
    operation in the description, with the tool's schema as its body.
- **Elements in the description.** The schemas of new and changed elements are taken
  from the tools `create_elements` and `update_elements`, so that REST and MCP cannot
  drift apart: one schema with `type` and the fields of every kind, as the tools have
  it (a schema per kind with a discriminator would duplicate `ElementSpecs` by hand).
  Unknown fields are refused, so that typos do not vanish silently. Answers use the
  summary of an element that `read_board` gives.
- **Shared call limit.** The 120 calls a minute are counted per token in one
  `TokenCalls` for MCP and REST together.
- **Board tokens.** `access_tokens` gets a nullable `board_id` (references `boards`,
  cascade on delete). A token without one is the account token of today. A board token
  is made in the sharing dialog by anyone with access to the board; "Read and edit"
  is offered only to editors and owners. Every request checks the role again, so a
  token never outlives the person's access: losing access or a lower role is effective
  at once. A board token reaches only its board: listing boards returns that one,
  `POST /boards` is refused, and the MCP server behaves the same. Board tokens count
  towards the 20 live tokens of the account. Owners of the board see all its tokens
  (name, person, scope, last use) and can revoke each.
- **Errors.** RFC 9457 `application/problem+json` with a stable `code`
  (`unauthorized`, `forbidden`, `not_found`, `locked`, `invalid`, `too_large`,
  `rate_limited`), 429 with `Retry-After`.
- **Limits.** The same windows as MCP, counted per token and shared between MCP and
  REST: 120 calls and 2,000 changed elements per minute, request bodies up to 1 MB.
- **OpenAPI and Swagger.** `springdoc-openapi-starter-webmvc-ui` 3.x (the line for
  Spring Boot 4), limited to the package `app.boardcraft.publicapi`, so that the app's
  own endpoints are not described. The description is served at
  `/api/v1/openapi.json`, the Swagger UI at `/api/v1/docs`, which springdoc redirects
  to its files under `/api/v1/swagger-ui/` (nginx already passes `/api/` on; files
  under `/swagger-ui/` would end in the SPA). Both are readable without a token; the UI has "Authorize" for a bearer
  token. Descriptions in the OpenAPI document are English only.
- **Switch.** A new instance setting `api_enabled`, on by default, on the admin page
  next to the MCP switch. Off: everything under `/api/v1` answers 404.

## Risks / Trade-offs

- A token in a script is a secret on another machine. Mitigation: board tokens, read
  only by default, expiry preselected at 90 days, prefixes that secret scanners know,
  last use shown.
- Two surfaces on one logic make `BoardTools` larger. Splitting out typed methods keeps
  MCP's argument parsing apart from the rules.
- The API is a promise: field names of elements become hard to change. The schemas
  name only fields the app already stores and keeps.

## Migration Plan

One Flyway migration adds `board_id`; existing tokens stay account tokens. The new
switch is on, so after an update the API is there; administrators who do not want it
turn it off.
