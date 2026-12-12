# Tasks

## 1. Emoji set as static files

- [x] 1.1 Add `@iconify-json/twemoji` and `emojibase-data` as exactly pinned dev dependencies; a unit test fails if the version in the emoji folder name differs from the installed `@iconify-json/twemoji` (`npm test`).
- [x] 1.2 Write `frontend/scripts/emoji.mjs`: write `public/assets/emoji/twemoji-<version>/index.json` (offered emoji with label, keywords, GitHub and CLDR shortcodes, group, toned strings; only emoji emojibase lists and Twemoji draws; no components), one `<hexcode>.svg` per emoji and toned variant (`viewBox="0 0 36 36"`, ids prefixed with the hexcode), and `LICENSE` with the CC-BY 4.0 credit. Call it from `npm run icons`; git-ignore the folder. Verify: `npm run build` puts the files and index under `dist/assets/emoji/`, and prints the count.
- [x] 1.3 The same script writes `backend/src/main/resources/emoji/emoji.txt` (every offered emoji and toned variant, fully qualified, sorted, never dropping lines already in the file) and prints added and disappeared emoji. Unit test that the committed file contains every emoji of the installed versions.
- [x] 1.4 Name Twemoji, its CC-BY 4.0 licence and emojibase (MIT) in the README's third-party section and describe emoji next to icons in the feature list. Verify by reading the README.

## 2. Model and drawing

- [x] 2.1 `model.ts`: `EmojiData`, `EmojiElement`, `'emoji'` in `ElementType`, `EMOJI_SIZE = 64`, `GlyphElement = IconElement | EmojiElement`, `isGlyph` for both, `colorsFor('emoji')` empty. Unit tests: emoji resize square alone and in a mixed selection, docking points on an emoji, a connected copy keeps the emoji and size (`geometry.test.ts`, docking and actions tests).
- [x] 2.2 `emoji.ts`: cache of SVG bodies by emoji with `loadEmoji(list)` and `useEmojiBody`, `missing` for a failed fetch or a string that is not a well-formed emoji of the index; the store loads the emoji on a board and those arriving from others. Unit test with a mocked fetch, including a refused string.
- [x] 2.3 `ElementView` draws an emoji as nested SVG over a transparent hit rectangle, with the icon placeholder for `missing`; Enter and double-click do nothing; the colour button is hidden for emoji alone and leaves them out of a mixed selection. Component tests in `BoardScreen.test.tsx`.
- [x] 2.4 `picture.ts` awaits the emoji of the board next to the icons; a test that the picture of a board with an emoji contains its drawing inline.

## 3. One picker frame for icons and emoji

- [x] 3.1 Split `IconPicker.tsx` into the frame `GlyphPicker.tsx` (flyout, tabs, search combobox, category select, virtualised listbox, keyboard, drag-out, status line, footer slot) and `iconSource.ts`; the icon tab behaves exactly as before. The existing icon picker tests pass unchanged apart from the tool's name.
- [x] 3.2 `store.emojiChoice` (tab, tone, recent emoji) in `localStorage` next to the unchanged `iconChoice`; `store.emojiChosen` beside `iconName`, choosing one lets go of the other; `placeEmoji` at 64 × 64 and back to select. Unit tests for what is read back, component tests for placing.
- [x] 3.3 `emojiSource.ts` and `emojiSearch.ts`: index loading, search over label, keywords and shortcodes (`:` for shortcodes only), categories, recent first, `<img>` cells named by label, the skin-tone row and the credit line as footer; the chosen tone is applied to emoji with tones. Unit tests for the search ranking and tones; component tests for tabs, tab remembered, nothing found, skin tone kept, credit shown.
- [x] 3.4 The toolbar tool shows "Emoji and icons" (key `I`, editors only); the picker opens on the last tab, the first time on "Emoji"; only the shown tab's index is loaded. Component test for both, and the `vite build` output keeps the picker and both indexes out of the main chunk.
- [x] 3.5 End-to-end tests: place an emoji by click and by drag, dock an arrow to it, export a board with an emoji, and the emoji tab at phone size (inside the window, no island covered, cells at least 44 px), in the touch projects as well.

## 4. Server

- [x] 4.1 `EmojiSet` reads `emoji/emoji.txt` once; `ElementCheck` gets the type `emoji` with `x, y, w, h, emoji`, refuses an emoji not in the set and sets `h` to `w`. Server tests for a valid emoji with tone, "ab", two emoji, an unknown emoji and a non-square box.
- [x] 4.2 Migration `V10__any_emoji_reactions.sql` (renumbered if another lands first) drops the check of six names on `element_reactions.emoji` and adds a length check; test that rows from before still load.
- [x] 4.3 `ElementReactions` accepts the six names or an emoji of `EmojiSet`, refuses a 21st different emoji per element in the same transaction, and orders chips by the six first, then by first given. Server tests for each, and for adding to an existing chip when a note has 20.

## 5. Reactions with the picker

- [x] 5.1 Normalise before sending: an emoji equal to one of the six (ignoring `fe0f`) is sent as its name. Unit test in `reactions.test.ts`.
- [x] 5.2 "More emoji…" in the React menu opens the emoji tab of `GlyphPicker` without drag; choosing gives the reaction and closes it; the refusal for a 21st emoji is announced. Component tests for an editor and a viewer.
- [x] 5.3 Quick reactions and chips draw their emoji from the set; chips in the new order. Component test for the order; update the e2e test for reactions.

## 6. Finish

- [x] 6.1 Run `npm run lint`, `format:check`, `typecheck`, `test`, `build`, `test:e2e` and `./mvnw clean verify`; renumber the migration if main got another one meanwhile.
- [x] 6.2 File the issue for the `:name` shortcut on the board with `status: open` and `area: board`, and link it from #67.

## Workflow follow-up

- Archive the change and open the pull request with `Closes #67`.
