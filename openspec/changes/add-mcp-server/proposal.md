# An MCP server for AI assistants

Issue: #142

## Why

AI assistants (Claude Code, Claude Desktop, Cursor, VS Code and others) work with outside tools through the Model Context Protocol. Boardcraft has no such interface, so an assistant cannot look at a board or put its result on one; people copy text back and forth by hand. A remote MCP server inside Boardcraft lets an assistant read and edit boards on behalf of a signed-in person, with exactly that person's rights, and it is the base for the assistant panel (#143) and for the OAuth sign-in of hosted clients (#144).

## What Changes

- A remote MCP server in the backend at `/mcp` (Streamable HTTP, stateless), built on the official MCP Java SDK. It runs wherever Boardcraft runs, needs no extra service and works with several server instances (#19).
- **Sign-in in this first step: personal access tokens.** A person creates a token in the account settings ("Assistants"), names it, chooses "Read only" or "Read and edit" and an expiry, sees it once, and can revoke it at any time. Only its hash is stored. A client sends it as `Authorization: Bearer …`. Tokens work only on `/mcp`, never on the rest of the API. OAuth for clients that need it (claude.ai, Claude Desktop, mobile) follows in #144 and reuses the same scopes and checks.
- **Tools to read:** list the boards the person can open, read a board (its elements with type, text, position, size, colour, connections, labels, locks and groups), search elements by text on one board or all.
- **Tools to edit:** create notes, text, shapes and arrows (with labels); change and move elements; delete elements; group and ungroup; arrange several elements in a row, column or grid. Every change goes through the same checks as the editor (`ElementCheck`), is stored like any edit and reaches everybody on the board live through the room, so the board history records it as the person's edit.
- **Rights are those of the person:** every call checks the person's role on the board. Viewers and read-only tokens can only read; locked elements are not changed, moved or deleted; disabled accounts and boards in the trash are not reachable.
- **Control:** the account settings list the tokens with their last use; an administrator can switch the MCP server off for the instance; calls are rate limited per token.

Not in this change: OAuth and the consent page (#144), the assistant panel in the app (#143), MCP resources and prompts, marking assistant edits as "via assistant" in the history (follow-up issue), owner-only actions (renaming, members, deleting boards), images, videos, pen strokes and the other special elements as things to create.

## Capabilities

### New Capabilities

- `mcp-server`: the MCP endpoint, its tools, the rights it enforces and its limits.
- `access-tokens`: personal access tokens for assistants, created, listed and revoked in the account settings.

### Modified Capabilities

- `administration`: a switch for the MCP server of the instance.

## Impact

- Backend: new package `app.boardcraft.mcp` (endpoint, token filter, tools, element summaries), `AccessTokens` repository, a migration `V20__access_tokens` (number checked against open pull requests before merging), `BoardRooms` gains an entry point for changes that do not come from a browser connection, `SecurityConfiguration` gets a second filter chain for `/mcp`, instance setting `mcp_enabled`.
- Dependencies: `io.modelcontextprotocol.sdk:mcp-core` and `mcp-json-jackson3` (2.2.x), which bring `reactor-core`.
- Frontend: settings section "Assistants" (server address, how to connect, tokens), admin switch.
- Docs: how to connect Claude Code, Cursor and the MCP Inspector.
