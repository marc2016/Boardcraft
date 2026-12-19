# Proposal

Issue: #360

## Why

After a workshop people want a results document to send around: what was on the board,
what came out of it, decisions and next steps, as a PDF. The assistant can summarise in the
panel (#347, #348) and a board can be printed as a picture (#65), but there is no written
results document.

## What Changes

- A new request to tap, "Results document (PDF)", in the row of suggestions and in the
  board's menu next to "Export as PDF" (the menu entry opens the panel and sends it once the
  privacy note is read). It is an ordinary request of kind `document`.
- The server tells the model a fixed outline: title, goal, summary, results per area,
  decisions, open points, next steps, and votes only where there are any; in the language of
  the request, resting every point on the board, without date or participants.
- Below such an answer the panel offers "Save as PDF", with a switch "With a picture of the
  board". The document is laid out on A4 pages in the app's typeface, with the board's name
  and the date under the title, the picture on a page of its own, and handed to the print
  dialog like #65; no PDF library.
- Changes to the document are asked for in the conversation ("shorter", "in English"), and
  "Copy" and "Put on the board" work as for any answer.

## Impact

- `backend/.../assistant/AssistantRuns.java` (kind `document`), `AssistantTests`.
- `frontend/src/whiteboard/resultsPdf.ts` (new), `pdf.ts` (`printHtml` shared),
  `AssistantPanel.tsx`, `BoardIsland.tsx`, `store.ts` (`askAssistant`), i18n in all eight
  languages.
- Nothing is stored beyond the kept conversation (#345).
