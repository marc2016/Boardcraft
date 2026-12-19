# Design

- A turn gets `at` (ISO time): the browser sets it when a request is sent and when an answer
  is done; the server sets it when it appends a kept turn. Turns without `at` (from before)
  show no time and no day separator.
- `dayStarts(turns)` returns the indexes where the local day changes; the separator reads
  "Today", "Yesterday" or the date through `formatDate`.
- Times go through `formatTime`/`formatDateTime` in `lib/format.ts`, so they follow the language.
- Markdown stays with the renderer from #347 (`AnswerText`), no new library.
