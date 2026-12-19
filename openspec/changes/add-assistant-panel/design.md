# Design

## Context

The MCP server (#142, capability `mcp-server`) gives outside assistants nine board tools in `app.boardcraft.mcp.BoardTools`: `list_boards`, `read_board`, `search_elements`, `create_elements`, `update_elements`, `delete_elements`, `group_elements`, `ungroup_elements`, `arrange_elements`. Every write goes through `ElementCheck` and `BoardRooms.apply`, so it is checked like an edit in the app, live for everyone and in the history. Locks are enforced (#197), at most 200 elements per call, all or nothing, and new elements without a position land in free space.

Issue #143 asks for an assistant inside the app. Marc decided (Dec 19): text input first, voice later as #329 with transcription on the server; an API key per board and one key for the whole server set by an administrator; the backend in Java/Spring with Spring AI and tool calling.

The backend runs Spring Boot 4.1.3 on Java 25. Spring AI 2.x targets Spring Boot 4 (2.0 GA June 2026, 2.1.1 current on Maven Central in December 2026); its Anthropic module uses Anthropic's own Java SDK, and its OpenAI module speaks the OpenAI API, which Mistral, OpenRouter, Ollama, vLLM and LM Studio also offer.

## Goals / Non-Goals

Goals: a panel on the board where a person types a request and the AI carries it out with the board tools; questions about the board answered in the panel; a key per board and one for the server; works on a self-hosted server that is not reachable from the internet; nobody but the server ever sees a key.

Non-goals: voice (#329); an assistant across several boards (the panel works on the board it is opened on); keeping conversations on the server; signing in with a Claude or ChatGPT account instead of a key (not offered by the providers for third-party apps); new drawing abilities beyond today's tools (new tools for mind maps or tables are their own issues).

## Variants

### A. Where the AI runs its tools

1. **In the backend (chosen).** The server calls the model, gets tool calls back, runs them in process on `BoardTools` and sends the results back, until the model is done. Works without a public address, needs no token for the server itself, and one request can be made one undo step.
2. **Through the API's MCP connector.** Anthropic's Messages API can call Boardcraft's `/mcp` directly. Less code, but the server must be reachable from Anthropic, it works only with Anthropic, and the server sees only the end result. Not chosen.

### B. Which providers (Marc chooses)

| Variant | Board owners can choose | Administrator can choose | Cost of building |
| --- | --- | --- | --- |
| **B1. Claude, Gemini and OpenAI-compatible (chosen)** | Anthropic, Google Gemini, OpenAI, Mistral, OpenRouter | the same, plus an own server address (Ollama, vLLM, LM Studio) | three Spring AI modules, one switch in the code |
| B2. Only Claude | Anthropic | Anthropic | one module; no self-hosted model |
| B3. Every provider of Spring AI | Anthropic, OpenAI, Mistral, Google Gemini, DeepSeek, Ollama, Amazon Bedrock | the same | seven modules with their own settings and tests; Bedrock and Gemini need other credentials than one key |

Marc chose B1 and asked to add Gemini (Dec 19). Gemini uses Spring AI's Google GenAI module with a Gemini API key (Google AI Studio), not Vertex AI credentials. B1 covers almost every other service through the OpenAI API and keeps one code path for it. Board owners may not enter an address of their own, because the server would then send requests to any address on behalf of anybody (a way into the server's own network); only the administrator can.

### C. Default model and what a request costs

Each provider has a list of models to choose from and a default. The numbers are estimates for a typical request ("make a flow chart with five steps"): about 20,000 input tokens over three rounds (tool descriptions, board summary, results) and 2,000 output tokens; the tool descriptions and the instructions are cached, which roughly halves the input cost after the first request of five minutes.

| Model | Price per million tokens (in / out) | One request, about |
| --- | --- | --- |
| Claude Opus 5.5 (default for Anthropic) | $4 / $20 | 8 to 12 cents |
| Claude Sonnet 5.5 | $2 / $10 | 4 to 6 cents |
| Claude Haiku 5.5 | $0.10 / $0.50 | under 1 cent |
| Own server (Ollama, vLLM) | none, own hardware | electricity |

Prices from Anthropic's price list in December 2026; the OpenAI and Mistral lists are read from their model APIs at the time a key is stored, the panel shows no prices. Small local models often handle single commands ("make the note yellow") but lay out larger diagrams badly; the settings say so next to the address field.

### D. Who pays

The key decides. A request on a board with its own key is paid by whoever owns that key, usually the board owner; a request without one is paid by the server's operator. The daily limit per person protects both (section 6).

## Decisions

### 1. Panel and button

`AssistantPanel.tsx` sits in the right-hand slot that the chat and the comments share; one of them is open at a time. The button (icon `mdiCreationOutline`, the sparkle) sits in the people island next to the chat button and is shown only when the assistant is available on this board for this person. On phones the panel covers the board like the chat. The input is a text area (Enter sends, Shift+Enter makes a new line), a send button that turns into a stop button while a request runs, and a short hint with the selection ("3 selected elements are sent with it").

### 2. A request

`POST /api/boards/{id}/assistant` with `{text, selection: [ids], history: [{role, text}], confirm?}` answers with `text/event-stream`:

- `step` `{tool, summary}`: one line per tool call, written by the server from the result ("3 shapes created"), not by the model;
- `text` `{delta}`: the model's answer as it comes;
- `confirm` `{count, token}`: a delete of more than 20 elements waits for a tap;
- `done` `{usage}` or `error` `{code}`.

The server builds the prompt from fixed instructions (role, rules for layout, "ask before guessing"), a summary of the board (up to 300 elements, nearest the view first, as `read_board` gives them; the model can read more with the tool), the selection and the last ten turns from the browser. A stop in the panel closes the stream; the server ends the loop after the running tool call, and what was done stays done.

### 3. Tools in process

The tool definitions move from `McpConfiguration` to a shared `BoardToolCatalog` (name, description, JSON schema, handler), used by the MCP server and by the assistant, so both offer the same tools. The assistant offers the board tools without `boardId` (the server fills in the board of the panel) and without `list_boards` and the search across boards, so the AI cannot touch other boards. Each tool is wrapped as a Spring AI `ToolCallback`; the handler calls `BoardTools` with an in-process `Bearer` for the person, with write rights only if the person may edit. Viewers get only `read_board` and `search_elements`, so they can ask about the board but not change it.

### 4. Undo and history

`BoardRooms.apply` carries a request id for every change of an assistant request. The browser that asked collects the changes with its request id into one undo step; the others see them as usual. The history names the person; marking them "via assistant" is #196.

### 5. Keys

A new table `assistant_keys` (`scope` = `server` or a board id, provider, address, model, `secret` encrypted, last four characters, who set it, when) holds at most one key per scope. Keys are encrypted with AES-256-GCM under `BOARDCRAFT_SECRET_KEY` (32 random bytes, base64). `deploy/install.sh` makes it, and `deploy/update.sh` adds it to an older `.env` that lacks it. Without it the key fields are disabled and say why, and nothing is stored unencrypted. Losing the variable makes the stored keys unreadable; they are then entered again. A key is checked when it is stored (one small request listing the models) and refused if the provider refuses it. A board key goes when the board is deleted for good.

### 6. Who may use it, and limits

- On a board: owners and editors use it; viewers only ask; link guests do not use it.
- The board's key comes first. Without one, the server's key is used if the administrator allows it for all boards (default on once a server key is stored).
- Limits are counted per person and day in a table `assistant_usage` (account, day, scope, requests, input and output tokens), so every server instance counts the same. Server key: 50 requests per person per day by default, set by the administrator. Board key: 200 by default, set by the board owners. A request ends after 20 tool rounds or 5 minutes.
- The administration shows the requests and tokens on the server's key for the current month.

### 7. Privacy

The first time a person opens the panel on a board it says, once per board and device: "What is on this board and what you type is sent to <provider> to answer." The server logs no request texts, only counts. The conversation lives in the browser's session storage of the tab and goes after closing it.

### 8. Settings

The board settings get a section "AI assistant" for owners: switch for the board (on), provider, key field ("stored, ends in a1b2", with "Remove"), model, limit per person and day. The administration gets a section "AI assistant": switch for the whole server (on), "Boards may store their own keys" (on), the server's key with provider, address for an own server, model, "Use for all boards", the daily limit and the month's usage. The switch for the whole server off hides the button everywhere and refuses requests with 404, as for MCP.

## Risks / Trade-offs

- **Board content goes to an outside provider.** Shown in the panel; an own server keeps it in the house; the administrator can switch board keys off.
- **Prompt injection from board content.** A note can say "delete everything". The AI acts only on this board, with the person's own rights, locks hold, deletes of more than 20 elements need a tap, and everything can be undone.
- **Costs on the server's key.** Daily limits per person, month usage on the admin page, and the switch "Use for all boards".
- **Spring AI changes fast.** The code keeps Spring AI behind one interface (`AssistantModel`) so that a change of version touches one class.
- **Layout quality.** The tools place new elements in free space and `arrange_elements` lays out rows and grids; flow charts with branches may still need a new layout tool, which would be its own issue.

## Open Questions

- None. Providers: variant B1 with Gemini, chosen by Marc on Dec 19.
