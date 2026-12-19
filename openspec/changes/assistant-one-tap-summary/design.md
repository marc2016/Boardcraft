# Design

## Context

`AssistantPanel.tsx` has a text area, a send button and the conversation. Answers are shown as text with line breaks kept; models write Markdown anyway, so answers today show `**` and `-` as typed characters. The frontend has no Markdown library. A text element takes plain text of up to 10,000 characters, a width, a size and a colour.

Marc works mostly on a phone and does not want to type.

## Goals / Non-Goals

Goals: a summary of a board with one tap; an answer that can be read at a glance; an answer that can leave the panel.

Non-goals: suggestions invented by the model; a document element with rich text on the board; exporting a summary as PDF or file; sending it by mail.

## Decisions

### 1. Suggestions

A row of chips above the text field, scrolling sideways on a phone, hidden while a request runs. Which chips show is decided in the browser from fixed lists: without a selection "Summarise the results" and "What is still open?"; with a selection "Summarise the selection". #348 adds its own. Viewers see them too, because they only read.

A tap sends a request whose text is a fixed sentence from the translations (for example German "Fasse die Ergebnisse dieses Boards zusammen."), shown in the conversation as the person's turn. The full wording that shapes the answer is not in that sentence: the request carries `kind: "summary"`, and the server adds the matching paragraph of instructions for this request. So the visible turn stays short, the model answers in the person's language, and the wording can improve without touching eight translation files.

### 2. Formatting answers

A small renderer of its own turns a safe subset into React elements: `#` to `###` headings, `-` and `1.` lists (one level of nesting), `**bold**`, `*italic*`, `` `code` ``, paragraphs, and the pointers of #346. No HTML, no links, no images: anything else is shown as typed. It renders while the answer streams. A library (`react-markdown` with its tree of packages) was weighed against about 150 lines with tests; the subset is small and fixed, so the own renderer wins.

The instructions tell the model which formatting the panel shows and to use it sparingly: lists for lists, no tables.

### 3. Copy

"Copy" writes the answer to the clipboard as plain text with the list marks kept and pointers reduced to their words, and says "Copied" in the live region.

### 4. Put on the board

"Put on the board" creates one text element (size M, ink, 420 wide) with the answer as plain text: headings as their own lines, list items with "• ", pointers as their words. It is placed by a free-space search of its own (`assistantPlace.ts`: the first free place within what the person sees, otherwise to the right of what lies there), selected, and the view glides to it if the panel hid the place. It is the person's own edit through the store (one undo step), offered to editors and owners only. An answer longer than 10,000 characters is cut at the last full paragraph, and the panel says so.

### 5. The shape of a summary

Instructions for `kind: "summary"`: one sentence on what the board is about; then the results, grouped as the board groups them (tables, areas, clusters), most supported first, with the numbers (reactions, dots, mood) where there are any; then what is open or undecided. Only what the board says; no advice. At most about 200 words unless the board is large. Read the whole board first (#346).

## Risks / Trade-offs

- **A renderer of our own** may meet Markdown it does not know; that shows as plain text, which is today's state.
- **Fixed suggestions** may not fit every board. They are a start; the text field is still there.

## As built

- Kinds of this change: `summary`, `open` and `selection`; an unknown kind is refused with `invalid_kind`. The paragraph goes to the model as `<how_to_answer>` next to the request.
- The kind of a request is kept with the assistant's turn of the conversation (#345), for the follow-ups of #348.
- The renderer is split: `assistantText.ts` reads the formatting (tested without React), `AssistantPanel.tsx` shows it.

## Open Questions

None.
