# Design

- The document is the answer's Markdown, read with the parser of #347 (`answerBlocks`) and
  written as HTML: its first `#` heading is the title, `##` sections become `h2`; pointers of
  #346 become their words; nothing of the answer is taken for HTML.
- `printHtml(title, html)` is the hidden-frame printing of #65, taken out of `printBoard`, so
  both use the same way to the print dialog.
- The picture of the board is the standalone SVG of #65 for everything on the board, scaled
  to fit one A4 page below its heading.
- The menu entry calls `store.askAssistant('document')`: the store opens the panel and keeps
  the kind; the panel sends it once it can (privacy note read, nothing running).
- A document is not a separate preview view: the answer in the panel is the preview, and a
  wider panel (#357) shows more of it.
