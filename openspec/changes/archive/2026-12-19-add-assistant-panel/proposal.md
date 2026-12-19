# Proposal

Issue: #143

## Why

Today an AI can change a board only from outside, through an assistant such as Claude connected to the MCP server (#142). Most people will not set that up. They want to stay on the board, type "make a flow chart with three steps: idea, check, build" or "connect the note Budget with the note Plan and make it yellow", and see it happen. The board tools already exist and are checked like any edit; what is missing is a place to type and an AI that the server calls itself.

Spoken requests come later as their own issue (#329): the browser records, the server transcribes, and the text goes into the same assistant.

## What Changes

- **Assistant panel on a board.** A new button next to the chat opens a panel on the right side of the board (full screen on phones), in the place the chat and the comments use. A person types what should be built or changed, or asks a question about the board; the answer streams in, with a line for each step ("3 shapes created", "2 arrows created"). A stop button ends a request that runs.
- **The server calls the AI.** The backend sends the request, a summary of the board around what the person sees, and the current selection to an AI model, together with the board tools of the MCP server (read, create, change, delete, group, arrange), and carries out the tool calls itself, with the person's own role and through the same checks as every edit. Nothing has to be reachable from the internet, so a self-hosted Boardcraft works too. Spring AI talks to the providers; the loop around the tool calls is Boardcraft's own, so that it can show steps, stop, count and ask before large deletes.
- **Own key per board, or one for the server.** The owners of a board can store an API key for that board in the board settings: provider, key and model. An administrator can store one key for the whole server. A board's own key comes first; without it the server's key is used, if the administrator allows that. Keys are stored encrypted and never sent to a browser, which only sees the last four characters.
- **Providers.** Anthropic (Claude), Google Gemini, and every service that speaks the OpenAI API (OpenAI, Mistral, OpenRouter and others). The administrator can also enter the address of an own server, such as Ollama or vLLM, so that board content never leaves the house. The models to choose from are read from the provider when a key is stored, not fixed in the code, because providers retire models within months.
- **Visible and reversible.** Changes appear live for everyone, are made in the name of the person who asked, and one request is one undo step for that person. Before a request deletes more than 20 elements in all, the assistant asks, and only a tap on "Delete" in the panel deletes them.
- **Limits.** The administrator sets how many requests a person may make per day on the server's key (default 50). A board key has a limit per person (default 200) and one for the whole board (default 1,000 per day), which the board owners can change, so that a board with many editors cannot empty the owner's account. A request ends after 20 rounds of tool calls or five minutes, and a person runs one request at a time on a board.
- **Privacy.** The first time someone opens the panel on a board, it says which provider gets the board's content. The server keeps no conversation: the browser holds it for the open tab and sends the recent turns with each request.

## Capabilities

### New Capabilities

- `board-assistant`: the panel, who may use it, the board's own key, the server's key, providers and models, how requests run, what the AI may do, undo, limits, errors, privacy and how keys are kept.

### Modified Capabilities

- `administration`: a section "AI assistant" with the switch for the whole server, the server's key and the daily limit per person.

## Impact

- **Needs #330 first:** Spring AI 2.1 is built on Spring Boot 4.2; the backend runs 4.1.3.
- Backend: new package `app.boardcraft.assistant` (`BoardAssistantController` with a streaming answer, the tool loop, key store with encryption, limits). The tool definitions of the MCP server move into a public `BoardToolCatalog` in `app.boardcraft.mcp`, used by both. New dependencies: the Spring AI modules `spring-ai-anthropic`, `spring-ai-google-genai` and `spring-ai-openai`, without their starters, because the keys come from the database while the server runs. Migration with the tables `assistant_keys` and `assistant_usage`. New environment variable `BOARDCRAFT_ENCRYPTION_KEY`, made by `deploy/install.sh` and `deploy/update.sh` when it is missing.
- Frontend proxy `frontend/nginx/default.conf.template`: `/api` buffers answers today; the stream is sent with `X-Accel-Buffering: no`.
- Frontend `frontend/src/whiteboard/`: `AssistantPanel.tsx` with its button, one undo step from the changes of a request in `store.ts`, a section in `frontend/src/boards/BoardSettingsDialog.tsx`, a section on the admin page; texts in all eight languages. The account settings already have a section "Assistants" for MCP; the new texts say "AI assistant" to keep the two apart.
- Related: #196 (marking assistant edits in the history), #329 (voice), #19 (several server instances: the server keeps no state per conversation, so every instance can answer).
