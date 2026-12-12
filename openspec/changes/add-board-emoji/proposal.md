# Proposal

Issue: #67

## Why

People want to put emoji on a board: as stickers, to vote, to mark a note or to set a mood. Today a board only knows icons in one colour (#66), and reactions on sticky notes (#42) offer six fixed emoji, drawn by each device's own font so that they look different on Windows, macOS, Android and in an exported picture. The icon work left a picker frame, the drag onto the board and the behaviour of a square, text-free element ready for exactly this.

## What Changes

- **A new element: the emoji.** An emoji is a square element that shows one emoji, skin tones and flags included. It is selected, moved, resized (always square), duplicated, ordered, deleted, undone, docked to and copied from a docking point like an icon, and shown to everybody at once. It has no colour and no text.
- **One picker for emoji and icons.** The icon tool becomes the tool "Emoji and icons" (key `I` as before). Its picker gets two tabs, "Emoji" and "Icons", in one frame: search, categories, recently used, keyboard and finger use and dragging onto the board work the same in both. Below the grid the icons tab keeps its colour row; the emoji tab has a row with the six skin tones. The tab, the skin tone and the recent emoji are kept on the device.
- **The same picture for everybody.** Emoji are drawn from an open emoji set that the app ships, **Twemoji** (CC-BY 4.0), one file per emoji, loaded only when shown, like the icons. They look the same on every device, in the preview on the overview and in the exported PNG (and later in the PDF of #65).
- **Reactions use the same picker.** The six quick reactions stay as they are; "More emoji…" in the React menu opens the emoji tab of the same picker, so any emoji can be a reaction. Reaction chips and the quick reactions are drawn from the same set.
- **Checked by the server.** An emoji element stores only the emoji and its box. The server accepts only emoji the app ships and keeps the element square; for reactions it accepts the six names as today, or any emoji the app ships.

### Recommendation: ship Twemoji instead of using the system font

| | System font | Noto Emoji (Apache-2.0) | Twemoji (CC-BY 4.0) |
| --- | --- | --- | --- |
| Looks the same for everybody and in the export | no | yes | yes |
| Country flags | missing on Windows | not in the SVG set on npm (262 missing) | all |
| Newest emoji (Emoji 17) | depends on the device | yes | yes (the 19 of Emoji 18: not yet) |
| Can be put into the picture of a board | only as text, drawn differently per browser | yes, but 2,400 files have gradient ids to rewrite | yes, 47 files have ids to rewrite |
| Size shipped | 0 | about 24 MB | about 10 MB |
| Attribution | none | licence file | a visible credit, as CC-BY requires |

Twemoji is the only open set that is complete, flags included, small and easy to put into the board picture. The price is a visible credit line ("Emoji: Twemoji, CC-BY 4.0") in the picker and in the README, and the newest emoji (Emoji 18) come only when the set catches up. The system font is rejected because the issue asks for the same look everywhere and the exported picture would differ by browser; Noto because its SVG set lacks the flags and is more than twice the size.

### Assumptions (settled by the author, not confirmed by the owner)

- **One tool with tabs**, not a second tool, so that the toolbar stays short on a phone; the picker opens on the tab used last, the first time on "Emoji".
- **A new emoji is 64 × 64 board units**, a little larger than an icon (48), because emoji are pictures and carry detail.
- **The picker offers the emoji that both the emoji data and the set know**, without the parts that only build others (skin-tone swatches, single regional letters). Search is in English, as the interface.
- **The skin tone of the row applies to every emoji that has skin tones**; emoji with two people take the same tone for both.
- **A note shows at most 20 different reactions**; further ones are refused by the server, so the chips stay readable.
- **The six quick reactions keep their stored names**, so existing reactions need no conversion; choosing 👍 in the picker gives the same reaction as the quick 👍.

### Not part of this change

- Typing `:name` on the board as a shortcut for an emoji (proposed in the issue; filed as a new issue).
- Emoji in the text of notes, shapes and text elements.
- Animated emoji, custom or uploaded emoji, other emoji sets or a choice between sets.
- The PDF export itself (#65).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: a new element type "emoji" with square resizing, docking points and connected copies; how the server checks emoji; emoji in the exported image.
- `board-screen`: the toolbar's icon tool becomes "Emoji and icons"; one picker with the tabs "Emoji" and "Icons", the skin-tone row and the credit.
- `note-reactions`: any emoji of the set as a reaction through "More emoji…", chips in a fixed then given order, at most 20 per note, drawn from the shipped set.

## Impact

- **Web app**: `model.ts` (type `emoji`, `GlyphElement` grows to icon and emoji, `colorsFor`), `ElementView.tsx` and `BoardPicture.tsx` (drawing from the emoji cache), `picture.ts` (emoji loaded before a picture), `store.ts`, `Canvas.tsx`, `actions.ts` (placing), `Toolbar.tsx`, `IconPicker.tsx` split into a picker frame with an icon source and an emoji source, `SelectionBar.tsx` and `ReactionChips.tsx` (More emoji…, chips drawn from the set), `reactions.ts`, a new emoji loader and search.
- **Build**: `scripts/emoji.mjs` next to `scripts/icons.mjs` turns `@iconify-json/twemoji` (CC-BY 4.0) and `emojibase-data` (MIT) into versioned static files: a search index and one SVG per emoji. Two new dev dependencies; about 10 MB of small files in the image.
- **Server**: `ElementCheck` gets the type `emoji` and a list of known emoji (a committed resource generated from the same versions); `ElementReactions` accepts the six names or a known emoji and at most 20 different ones per note. A Flyway migration drops the fixed list of six from `element_reactions` (next free number at merge time; #71 may take one too).
- **Licence**: the CC-BY 4.0 licence and credit are delivered with the files, shown in the picker and named in the README.
- **Tests**: unit tests for the model, search, skin tones and the index; component tests for the picker tabs and reactions; end-to-end tests for placing, docking, exporting an emoji and reacting with a picked emoji; server tests for both checks and the migration; a test that the server's list matches the shipped set.
