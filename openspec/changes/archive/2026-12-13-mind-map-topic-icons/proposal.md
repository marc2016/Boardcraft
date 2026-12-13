# Proposal

Issue: #244

## Why

People use mind maps to weigh a decision: one branch for the pros, one for the cons. Today a topic is text only, so the only way to mark a point as pro or contra is to type "+" or "-" into it, or to place a loose emoji element next to it, which does not follow the topic when the layout moves it. A small marker on the topic itself makes such maps readable at a glance.

## What Changes

- **A mark on a topic:** every topic (the centre included) can carry one mark, drawn before its text: either an emoji of the board's emoji set or an icon of the board's icon set. Icons take the colour of the topic's branch. A topic without a mark looks as today.
- **Quick choice in the selection bar:** with topics selected, the selection bar shows a "Mark" button. It opens a small popover with ten common markers (➕ ➖ 👍 👎 ✅ ❌ ❓ ⭐ ⚠️ 💡), a "More…" entry that opens the existing emoji and icon picker (#66, #67), and "Remove mark" when a selected topic has one. Choosing sets the mark on every selected topic in one undo step.
- **Layout:** the size of a topic includes its mark, so the map lays out around it.
- **Everywhere a topic goes:** the mark is shared live, undone and redone, copied and duplicated with the topic, shown in exported pictures, the board preview and the time machine, announced by screen readers ("Pro: …" style label of the mark before the text), and checked by the server.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mind-maps`: topics may carry a mark (emoji or icon), set from the selection bar; the server accepts it; looks, layout and screen reader text account for it.

## Impact

- Frontend: `model.ts` (`TopicData.emoji?` / `icon?`), `mindmap.ts` (`topicSize`), `ElementView.tsx` (`Topic`), `SelectionBar.tsx` (new mark popover, `GlyphPicker` frame for "More…"), screen reader label, i18n in all eight languages.
- Backend: `ElementCheck.topic` accepts an optional `emoji` (from `EmojiSet`) or `icon` (from `IconNames`), never both. No migration: element data is JSON.
- Related: #240 (space at the end of a topic) touches the topic text editor in parallel; this change does not touch typing.
