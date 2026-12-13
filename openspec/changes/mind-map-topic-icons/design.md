# Design

## Context

Topics (`TopicData` in `frontend/src/whiteboard/model.ts`) hold text, side, order, folded and an optional colour. Their size comes from `topicSize` in `mindmap.ts`, which measures the wrapped text, and `ElementView.tsx` (`Topic`) draws them. The board already has an emoji set (Twemoji, #67: `emoji.ts`, `EmojiParts.tsx`, `emojiSource.tsx`) and an icon set (Material Design Icons, #66: `icons.ts`, `IconGlyph.tsx`, `iconSource.tsx`), both offered through `PickerFrame` in `GlyphPicker.tsx`. `ReactionPicker.tsx` shows how to open `PickerFrame` from the selection bar with a callback instead of dragging an element out. The server checks emoji against `EmojiSet` and icons against `IconNames` (`ElementCheck.emoji`, `ElementCheck.icon`).

## Goals / Non-Goals

**Goals:**
- One mark per topic, picked in one tap for the usual pro/contra markers.
- Reuse the existing sets, picker and server checks; no new assets.

**Non-Goals:**
- Several marks per topic, marks on other element types, counting or sorting by marks.
- Keyboard shortcuts to set a mark (can follow as its own issue).
- Setting marks through the MCP server (BoardTools); it passes unknown topic fields through unchanged only if it already does, otherwise left for a later issue.

## Decisions

- **Stored as `emoji?: string` or `icon?: string` on `TopicData`**, with the same values as the emoji and icon elements (fully qualified emoji; icon name). Two optional fields instead of one prefixed string keep the server checks identical to the existing elements. Setting one clears the other. An icon has no colour of its own: it uses `topicColor`, so recolouring a branch recolours its icons.
- **Size:** `topicSize` adds a square of one line height plus a gap (0.4 em) before the text. The text wraps in the remaining width, so the largest width of a topic stays as today. `sizedTopic` already resizes topics when their data changes, so setting a mark relays out the map through the same path as typing.
- **Drawing:** the mark sits at the top left of the text box, aligned to the first line, so it stays put when the text wraps. Emoji use the Twemoji file as the emoji element does; icons use `IconGlyph` (CSS mask), or the SVG path where the export needs inline content, as the icon element does today.
- **Selection bar:** a new button "Mark" shown when every selected element is a topic (as other type-specific buttons). Its popover holds a grid of ten emoji buttons, "More…" and, when needed, "Remove mark". "More…" opens `PickerFrame` with both `emojiSource` and `iconSource`, last tab remembered like the board picker; choosing sets the mark and closes it. Chosen emoji are recorded with `store.usedEmoji` so they show in "Recently used".
- **One undo step:** a store action `markTopics(ids, mark | null)` writes all topics and their layout in one step, like recolouring.
- **Screen reader:** the topic's accessible name begins with the emoji's or icon's label (already available from the sets' indexes, in the person's language after #245) followed by the text.
- **Server:** `ElementCheck.topic` reads optional `emoji` / `icon` with the existing set checks; both present → invalid. No migration, element data is JSON.

## Risks / Trade-offs

- [Emoji index not loaded when a topic is drawn] → draw from the file key, which needs no index; only the screen reader label waits for the index and falls back to the text alone.
- [Layout shift for others when a mark is set] → same as typing; `sizedTopic` and the layout already run on remote changes.
- [Parallel #240 edits the topic text editor] → this change does not touch the editor; the editor box must still start after the mark, so it reads the same offset from `mindmap.ts`. Merge main before the PR.
