# Design

## Ending the request

`ask_question` is built in `AssistantRuns` like `view_images`: a `BoardTool` that exists
only for the panel, marked as reading, so viewers get it too and no step line is shown.
It validates the question (1 to 300 characters), the options (2 to 6, unique labels of up
to 80 characters, descriptions cut at 200) and stores the cleaned question on the run. The
tool loop stops after the round in which it was called, like a delete waiting for a tap;
`Outcome.question` carries it to the controller, which sends the event `question` before
`done`. A second call in the same request is refused.

## The answer

The conversation lives in the panel. A question is kept on its assistant turn with a
state (`open`, `answered`, `skipped`). Sending any request marks open questions as
skipped, except the one answered, which keeps the answer. The history sent with a request
renders a question as `[You asked: … Options: a | b]` after the turn's text, so the model
reads its own question and the person's next request as the answer.

## Why not a pause in the request

Holding the request open until the person taps would keep a model call, a stream and the
per-person lock open for minutes; ending it and answering with the next request needs no
new state on the server and counts as an ordinary request against the limits.

## With kept conversations (#345)

Where the server keeps the conversation, the assistant turn keeps its `question`, and a
request that answers it carries `answering` (the turn's id), kept as `answers` on the
person's turn. When the conversation is read, each question is settled from the turns
after it: answered by the next request that names it, skipped by any other, open
otherwise. The history the server builds renders the question as in the browser.
