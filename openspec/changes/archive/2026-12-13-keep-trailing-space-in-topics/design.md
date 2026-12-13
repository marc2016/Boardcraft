## Context

A topic is sized to its text (`topicSize` in `mindmap.ts`): `wrapText` trims the spaces at the end of each line, so the box is as wide as the visible letters. While the topic is typed, a `<textarea>` with `white-space: pre-wrap` lies over it at exactly the width of that box. Spaces at the end of a line in `pre-wrap` hang, but Chrome and WebKit put the caret after them on the next line when they do not fit, which shows as a new line. Firefox keeps the caret on the line.

## Decisions

- **Widen the field, not the topic.** The field gets the width of the widest run of spaces at the end of a line (plus a pixel for rounding) on each side. Its text is centred, so the letters stay where the board draws them; with a space at the end they move by half a space while it is typed. Making the topic wider instead would let stored spaces change its size and the layout of the map.
- **Only topics.** Notes, shapes and texts have a width of their own that does not follow the text, so a space at their end hangs only at the right edge, as in any text field.

## Risks

- At the largest width of a topic, the wider field could fit a word that the board breaks onto the next line. The difference is at most the spaces typed at the end, and goes away once the next letter is typed.
