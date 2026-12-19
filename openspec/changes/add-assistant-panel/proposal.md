# Proposal

Issue: #143

## Why

Today an AI can change a board only from outside, through an assistant such as Claude connected to the MCP server (#142). Most people will not set that up. They want to stay on the board, type "make a flow chart with three steps: idea, check, build" or "connect the note Budget with the note Plan and make it yellow", and see it happen. The board tools already exist and are checked like any edit; what is missing is a place to type and an AI that the server calls itself.

Spoken requests come later as their own issue (#329): the browser records, the server transcribes, and the text goes into the same assistant.

## What Changes

- **Assistant panel on a board.** A new button next to the chat opens a panel on the right side of the board (full screen on phones), in the place the chat and the comments use. A person types what should be built or changed, or asks a question about the board; the answer streams in, with a line for each step ("3 shapes created", "2 arrows created"). A stop button ends a request that runs.
- **The server calls the AI.** The backend sends the request, a short summary of the board and of the current selection to an AI model, together with the board tools of the MCP server (read, create, change, delete, group, arrange), and carries out the tool calls itself, with the person's own role and through the same checks as every edit. Nothing has to be reachable from the internet, so a self-hosted Boardcraft works too. Spring AI drives the tool calls.
- **Own key per board, or one for the server.** The owners of a board can store an API key for that board in the board settings: provider, key and model. An administrator can store one key for the whole server. A board's own key comes first; without it the server's key is used, if the administrator allows that. Keys are stored encrypted and never sent to a browser, which only sees the last four characters.
- **Providers.** Anthropic (Claude), Google Gemini, and every service that speaks the OpenAI API (OpenAI, Mistral, OpenRouter and others). The administrator can also enter the address of an own server, such as Ollama or vLLM, so that board content never leaves the house.
- **Visible and reversible.** Changes appear live for everyone, are made in the name of the person who asked, and one request is one undo step for that person. Before deleting more than 20 elements in one request the assistant asks, and only a tap on "Delete" in the panel lets it go on.
- **Limits.** The administrator sets how many requests a person may make per day on the server's key (default 50); a request ends after 20 rounds of tool calls. Board keys have their own, higher default (200 per person per day), which the board owners can change.
- **Privacy.** The first time someone opens the panel on a board, it says which provider gets the board's content. The server keeps no conversation: the browser holds it for the open tab and sends the recent turns with each request.

## Capabilities

### New Capabilities

- `board-assistant`: the panel, who may use it, the board's own key, the server's key, providers, how requests run, what the AI may do, undo, limits, privacy and how keys are kept.

### Modified Capabilities

- `administration`: a section "AI assistant" with the switch for the whole server, the server's key and the daily limit per person.

## Impact

- Backend: new package `app.boardcraft.assistant` (controller with a streaming answer, the tool loop, key store with encryption, limits); the tool bodies of `app.boardcraft.mcp.BoardTools` are used in process, not over HTTP. New dependency Spring AI (Anthropic, Google GenAI and OpenAI modules). Migration with a table `assistant_keys` for board keys and the server key. New environment variable `BOARDCRAFT_SECRET_KEY`, made by `deploy/install.sh` and `deploy/update.sh` when it is missing.
- Frontend `frontend/src/whiteboard/`: `AssistantPanel.tsx` with its button, a section in `frontend/src/boards/BoardSettingsDialog.tsx`, a section on the admin page; texts in all eight languages.
- Related: #196 (marking assistant edits in the history), #329 (voice), #19 (several server instances: the server keeps no state per conversation, so every instance can answer).
