# Design

## Context

The website was last brought up to date on Dec 14 (#260, #298). Everything named here
is merged into `main` and archived under `openspec/changes/archive/`; the open issues
(#374 spoken requests on real devices, #349 formatted text in notes, #332 real
providers, #198 MCP resources, #196 assistant edits in the history, #316/#317 Jira)
stay out of the features.

## Decisions

- **The assistant gets an area of its own.** It has grown into the largest part of the
  app since 0.2.0, so it gets its own feature area, next to the existing one for the
  MCP server, which is renamed so that the two are not confused: one is the panel on the
  board with a key of the board or the server, the other lets assistants outside
  Boardcraft work on boards.
- **Say what it needs.** The panel works only with an API key, which an owner stores for
  a board or an administrator for the server, with Anthropic, Google Gemini, OpenAI,
  Mistral, OpenRouter or an own OpenAI-compatible server. The area says so in its first
  lines, so that nobody expects an assistant out of the box.
- **Two new pictures, taken like all the others.** `app-assistant.png` shows a voting
  board (sticky notes with dots, a dot pool, a mood meter) with the assistant panel
  open, holding a kept conversation: the request "What do the votes say?", the steps and
  an answer with pointers to the notes. The screenshots command mocks the panel's
  availability and the kept conversation, as it mocks every other answer of the server.
  `app-voting.png` shows the same board closer, without the panel, for the workshop
  area. Both are retaken with `npm run screenshots -- assistant` or `-- voting`.
- **No new recording.** The panel's streaming would need a mocked stream of events and
  changes over the board socket; a still picture of a finished conversation shows the
  same and stays simple. A recording can follow in its own issue.
- **Translations.** Every new or changed text gets its key in all eight files of
  `website/i18n/`, written in the informal address of each language and with the terms
  of the app, and `node scripts/build-website.mjs --update-english` takes the English
  from the page.

## Risks

- The answer in the picture is written by hand, not by a model. It is a picture of what
  the panel shows, not a claim about what a model answers, as the notes on the boards
  in the other pictures are written by hand too.
