# Tasks

Before stage 1: Spring Boot 4.2 (#330) is merged.

## 1. Server: ground work

- [ ] 1.1 Trial, thrown away afterwards: Spring AI 2.1 BOM with `spring-ai-anthropic`, a hand-built `AnthropicChatModel`, one streamed round with a tool call and its result on Spring Boot 4.2 and Java 25; note what differs from the design (cache options, effort, thinking parts, history as plain text turns)
- [ ] 1.2 Move the tool definitions from `McpConfiguration` into a public `BoardToolCatalog`, with the tools bound to one board (no `boardId`, no `list_boards`, search on this board only); MCP keeps working unchanged (its tests stay green)
- [ ] 1.3 Migration: tables `assistant_keys` and `assistant_usage`; instance settings for the switches and the limit
- [ ] 1.4 `SecretBox` (AES-256-GCM under `BOARDCRAFT_ENCRYPTION_KEY`, scope as associated data, derived key for delete tokens); `install.sh` makes the variable, `update.sh` adds it when missing; `.env.example` and README
- [ ] 1.5 `AssistantKeys`: store, check by reading the provider's models, read without the key, remove; board keys go with the board and stay out of exports, copies and templates
- [ ] 1.6 Request id on the changes in `BoardRooms.apply` and in the message to the browsers

## 2. Server: the assistant with Claude

- [ ] 2.1 `AssistantModel` (build a chat model for a key, list models, map errors) and its Anthropic form: adaptive thinking, low effort, cached instructions and tools, no temperature, stop reasons `refusal` and `max_tokens`
- [ ] 2.2 The loop: streamed rounds, tool calls through the bound catalog, step lines, whole assistant messages passed back, 20 rounds, 5 minutes, stop when the browser is gone, usage counted
- [ ] 2.3 `BoardAssistantController`: `POST /api/boards/{id}/assistant` as a stream (`step`, `text`, `confirm`, `done`, `error`) with `X-Accel-Buffering: no` and a sign of life every 15 seconds; rights, guest refusal, key order, limits per person and per board, one request at a time (409), error codes
- [ ] 2.4 Prompt: fixed instructions, summary of the board nearest the view, selection, last changed elements, last ten turns
- [ ] 2.5 Deletes counted over the request; signed confirmation; `POST /api/boards/{id}/assistant/confirm` deletes exactly the signed elements
- [ ] 2.6 Admin endpoints for the section; board settings endpoints for owners; log entries without keys

## 3. App

- [ ] 3.1 `AssistantPanel.tsx` and its button next to the chat, one right-hand panel at a time, full screen on phones; for owners without a key the hint that leads to the board settings
- [ ] 3.2 Stream reading, step lines, stop, delete confirmation, the error texts of the design, privacy note once per board and device, conversation in session storage, view and last changed elements sent with a request
- [ ] 3.3 One undo step per request from the request id in `store.ts`
- [ ] 3.4 Section "AI assistant" in the board settings (owners change, editors see): provider, key, model from the provider's list or typed, limits, today's usage
- [ ] 3.5 Section "AI assistant" on the admin page
- [ ] 3.6 Texts in all eight languages; check the panel and the settings in German

## 4. More providers

- [ ] 4.1 Gemini: `spring-ai-google-genai` with an API key, `v1beta`, thought signatures kept; model list; errors mapped
- [ ] 4.2 OpenAI-compatible: `spring-ai-openai` (Chat Completions) for OpenAI, Mistral and OpenRouter; the administrator's own address, no redirects; model list or typed model

## 5. Checks

- [ ] 5.1 Backend tests with a fake model that returns fixed tool calls: rights, role taken away during a request, locks, limits per person and board, key order, deletes summed over calls, a forged or expired delete token, no key in any answer or log
- [ ] 5.2 Unit and e2e tests of the panel with a mocked stream (desktop and phone), one undo step, the owner's hint without a key
- [ ] 5.3 One real run per provider when its stage is done (a flow chart with five steps, a change of the selection, a question): Anthropic, Gemini, a local Ollama; keys from Marc
- [ ] 5.4 One run through the real nginx of `compose.yaml`: the answer arrives piece by piece, and a request longer than a minute is not cut
- [ ] 5.5 `openspec validate add-assistant-panel --strict` and `scripts/check-openspec-issues.sh`
