# Tasks

## 1. Server

- [ ] 1.1 Add Spring AI (BOM, Anthropic, Google GenAI and OpenAI modules) and check that it runs with Spring Boot 4.1 and Java 25
- [ ] 1.2 Move the tool definitions from `McpConfiguration` into a shared `BoardToolCatalog`; MCP keeps working unchanged (its tests stay green)
- [ ] 1.3 Migration: tables `assistant_keys` and `assistant_usage`; instance settings for the switches and the limit
- [ ] 1.4 `SecretBox` (AES-256-GCM under `BOARDCRAFT_SECRET_KEY`); `install.sh` makes the variable, `update.sh` adds it when missing; `.env.example` and README
- [ ] 1.5 `AssistantKeys`: store, check with the provider, read without the key, remove; board keys go with the board
- [ ] 1.6 `AssistantModel` around Spring AI: a chat model per key (Anthropic, Gemini with a Gemini API key, OpenAI-compatible with address), cached per key
- [ ] 1.7 `AssistantController`: `POST /api/boards/{id}/assistant` as a stream (`step`, `text`, `confirm`, `done`, `error`), rights, guest refusal, key order, limits, 20 rounds, 5 minutes, stop
- [ ] 1.8 Tool callbacks for the board of the panel; reading tools only for viewers; deletes over 20 elements wait for a signed confirmation
- [ ] 1.9 Request id on the changes in `BoardRooms.apply` for one undo step
- [ ] 1.10 Admin endpoints for the section; board settings endpoints for owners; log entries without keys

## 2. App

- [ ] 2.1 `AssistantPanel.tsx` and its button next to the chat, one right-hand panel at a time, full screen on phones
- [ ] 2.2 Stream reading, step lines, stop, delete confirmation, error texts, privacy note once per board and device, conversation in session storage
- [ ] 2.3 One undo step per request from the request id
- [ ] 2.4 Section "AI assistant" in the board settings (owners change, editors see)
- [ ] 2.5 Section "AI assistant" on the admin page
- [ ] 2.6 Texts in all eight languages; check the panel and the settings in German

## 3. Checks

- [ ] 3.1 Backend tests with a fake model that returns fixed tool calls: rights, locks, limits, key order, confirmation, no key in any answer
- [ ] 3.2 Unit and e2e tests of the panel with a mocked stream (desktop and phone)
- [ ] 3.3 One real run each against Anthropic and Gemini with test keys, and one against a local Ollama, if a key is at hand
- [ ] 3.4 `openspec validate add-assistant-panel --strict` and `scripts/check-openspec-issues.sh`
