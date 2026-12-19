# Design

## Context

The model's answer streams as text into a paragraph with `whitespace-pre-wrap`. The prompt holds a summary of up to 300 elements as `BoardTools.summary` gives them: id, type, box, text, colour and a few fields. `ElementReactions` stores who reacted with which of the quick emoji to which note; the summary does not include it. A mood meter stores its sliders in `votes` (key, value 0 to 100, a name on named meters); the summary leaves them out. `read_board` returns at most 1,000 elements and says how many it left out, but cannot return the rest of an unfiltered board.

The board has code to glide the view to elements (following, "Show everything") and to light elements up (`Highlights.tsx`, #242).

## Goals / Non-Goals

Goals: an answer leads to the elements it is about; questions about results ("what was liked most?", "how is the mood?") can be answered; an answer about "the board" rests on the whole board.

Non-goals: a search index or embeddings (boards fit into a model's context in pages); answers across boards (#343); reading pen strokes (#344 names a rendered picture as a later step); telling others about the pointer (highlighting for everybody is the person's own action).

## Decisions

### 1. Pointers

The model marks an element in its answer as `[[<id>|<words>]]`, or several as `[[<id>,<id>|<words>]]`. The instructions say: point to the elements an answer rests on, at most ten pointers per answer, words in the language of the answer. The server passes the text on as it comes. The panel parses complete pointers while streaming (an unfinished `[[` is held back until it closes or the stream ends) and shows the words as a link. Ids that are not on the board show as plain words. In the stored or sent history the pointer is kept as written, so that follow-ups know what was meant.

A tap selects nothing and changes nothing: the view glides so that the elements fit, and they light up locally with the look and the duration of a highlight (three seconds). On a phone the panel covers the board, so the tap also closes the panel; the assistant button shows a dot to come back.

A structured side channel (a tool `point_to`) was considered: it would separate text and pointers and lose where in the sentence a pointer belongs.

### 2. Results in what is read

- A note's summary gets `reactions: {"thumbs-up": 4, "heart": 1}` when it has any. Counts only; who reacted is not sent.
- A mood meter's summary gets `answers` (count), `average`, `lowest`, `highest`, and on a named meter `values` with name and value. An anonymous meter never gives single values, and with fewer than three sliders only `answers` and `tooFew`, so that a value cannot be tied to a person.
- `read_board` reads the reactions of the returned notes with one query (`ElementReactions.of(boardId, ids)`).

### 3. The size of the board

The prompt gets a line before the summary: "The board has 742 elements (510 notes, 80 shapes, …). The 300 nearest to the view are listed; 442 are not." and the bounding box of everything. Instructions: "For a question about the whole board, a count or a summary, read what is not listed before you answer." `read_board` gets `offset`, answers with `kinds` and `bounds` for the whole board, and names `nextOffset` when elements are left out.

### 4. Instructions for questions

"Answer from what is on the board. If the board does not say, say so. Keep what people wrote apart from what you conclude, and mark your conclusions as yours. Give numbers where you count."

### 5. MCP

`read_board` returns reactions and mood values as above and takes `offset`. Pointers are a matter of the panel only.

## Risks / Trade-offs

- **A model that writes broken pointers.** Shown as plain words; a test covers the parser with cut and nested brackets.
- **More input tokens** on boards with many reactions: one small object per note that has any.
- **Anonymity of mood meters.** Aggregates only, and none below three sliders.

## Open Questions

None.
