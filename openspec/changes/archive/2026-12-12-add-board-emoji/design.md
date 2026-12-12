# Design

## Context

The icon change (#66, archived as `2026-12-12-add-board-icons`) built the parts this change reuses and named them for it: `isGlyph`/`GlyphElement` in `model.ts` (square, text-free, four docking points), `Flyout.tsx` and `useDragOut.tsx` (the surface next to the toolbar and dragging a choice onto the board), `IconColors` (the colour row), and `scripts/icons.mjs`, which turns an npm package into versioned static files under `public/assets/icons/` plus a committed name list for the server. `IconPicker.tsx` is still one component for one source; its header says emoji are meant to come as a second source.

Reactions (#42) are stored in `element_reactions` with a `CHECK (emoji IN (…six names…))`; the server's `ElementReactions.EMOJI` holds the same six names, and the web app maps them to characters in `REACTION_EMOJI`, drawn by the system font. There is no emoji picker yet: "React" is a menu of six buttons.

Pictures of a board (`picture.ts`, `BoardPicture.tsx`) are a standalone SVG that is drawn onto a canvas; they await the typeface and the icon drawings so that both are inline. A system-font emoji in that SVG would be drawn by whatever font the browser picks, which is why the set matters for export as well as for the board.

## Goals / Non-Goals

**Goals:**

- One picker frame with sources, so that icons and emoji differ only in their data, their cell and their row below the grid.
- Emoji drawn from shipped files everywhere: board, picture, picker, reaction chips.
- No conversion of stored reactions.

**Non-Goals:**

- A general plug-in system for further sets; the frame takes exactly the two sources it has.
- Rendering emoji inside text.

## Decisions

### Data: a new type `emoji`

`EmojiElement = Common & { type: 'emoji'; data: { x, y, w, h, emoji } }`, where `emoji` is the fully qualified Unicode string (for example `"👍🏽"`, `"🇩🇪"`), as `emojibase-data` writes it. The string, not a name or a hexcode, is stored, because it is what the server checks, what reactions store and what survives a change of set. `GlyphElement` becomes `IconElement | EmojiElement`; `isGlyph` covers both, so docking, square resizing, hit area and "no text" come for free. `colorsFor('emoji')` is empty, as for images, so the colour button is hidden for emoji alone and ignores them in a mixed selection. A connected copy copies `data.emoji`. New emoji are `EMOJI_SIZE = 64`.

Alternative: one type `glyph` with a `kind`. Rejected: icons are already stored as `icon`, and a second type keeps the server check and old clients simple.

### The emoji set: Twemoji from `@iconify-json/twemoji`, names from `emojibase-data`

The comparison is in the proposal. Twemoji is taken from `@iconify-json/twemoji` (one JSON with an SVG body per emoji, CC-BY 4.0, maintained by the jdecked fork, Emoji 17), not from `@twemoji/svg` (npm stopped at 15.0, 322 missing). Names, keywords, groups, skin-tone variants and shortcodes (GitHub and CLDR) come from `emojibase-data` (MIT). Both are dev dependencies, pinned exactly.

A script `frontend/scripts/emoji.mjs`, run by `npm run icons` right after `icons.mjs` (so `build` and `dev` need no change), writes into `public/assets/emoji/twemoji-<version>/` (git-ignored):

- `index.json`: for each offered base emoji `[emoji, label, keywords[], shortcodes[], group, tones?]`, where `tones` lists the five toned strings if the emoji has them, plus the group names. Only emoji that emojibase lists and Twemoji draws are offered; components (`group` 2) are left out.
- `<hexcode>.svg`: one standalone SVG per emoji, toned variants included, with `viewBox="0 0 36 36"`. The file name is the lower-case hexcode without `fe0f`, derived from the string, so a value never becomes a path by itself.
- `LICENSE` with the CC-BY 4.0 text and the credit.

The 47 bodies that carry `id`s (clip paths and masks of a few flags) get their ids prefixed with the hexcode, so that two different emoji in one picture cannot clash; the same emoji twice shares identical definitions, which is harmless.

The script also writes `backend/src/main/resources/emoji/emoji.txt` (one emoji string per line, every offered emoji and toned variant), which is committed. Like `mdi-names.txt` the list only grows: the script adds new ones and keeps those that disappear, and prints both. A frontend unit test regenerates it in memory and fails if the committed file differs.

### Loading and drawing

`emoji.ts` mirrors `icons.ts`: a cache `Map<emoji, body | 'missing'>`, `loadEmoji(list)`, `useEmojiBody(emoji)`. `ElementView` draws an emoji as a nested `<svg x y width height viewBox="0 0 36 36">` with the body inside and a transparent rectangle over the box as hit area; a `missing` emoji draws the same placeholder as an unknown icon. The body comes from our own build output, never from the network or from a person, and the cache refuses any string that is not in the loaded index or well formed as hexcodes, so inserting it as markup carries no injection risk. `picture.ts` gets `emojiOf(store)` next to `iconsOf(store)` and awaits both.

In the picker grid and in reaction chips, emoji are `<img src="…/<hexcode>.svg" alt="">` with the name on the cell, so the browser fetches only visible cells and caches them.

### The picker frame: `GlyphPicker` with two sources

`IconPicker.tsx` is split into:

- `GlyphPicker.tsx`, the frame (`PickerFrame`): the `Flyout`, a tab list (`role="tablist"`, the tabs "Emoji" and "Icons"), the search combobox, the category select, the virtualised `listbox` with its sections, keyboard handling, `useDragOut` per cell, the status line, and a footer slot. It takes a `source` and an `onChoose`/`onDrop` pair, so reactions can reuse it without placing.
- A source interface: `load(): Promise<Index>`, `search(index, query, category)`, `sections(index, category, recent)`, `Cell` (draws one entry), `label(entry)`, `Footer` (the colour row or the skin-tone row and credit).
- `iconSource.tsx` wraps the existing `iconSearch.ts`, `Glyph` cell and `IconColors` unchanged.
- `emojiSource.tsx` with `emojiSearch.ts`: the same prefix matching as icons over label, keywords and shortcodes (a leading `:` matches shortcodes only); label matches rank first.

The frame keeps the query when the tab changes, and each source loads its index on first show (`React.lazy` for the frame, a fetch per index). The icon side of the store stays as it was (`iconName`, `iconChoice` under its own key), so nobody loses their recent icons; the emoji side is added next to it: `store.emojiChoice` (`{ tab, tone, recent }` under `boardcraft.board.emoji`) and `store.emojiChosen` (the toned emoji and its base). Choosing one lets go of the other, and placing dispatches on what is chosen (`placeGlyph` → `placeEmoji` or `placeIcon`). The tool id stays `icon` in the code, so toolbar position, key and tests keep working; its visible name becomes "Emoji and icons".

The skin tone is applied when an emoji is chosen: if the entry has `tones`, the chosen tone's string is placed, otherwise the base. The grid shows the toned form, so what one sees is what one gets.

### Reactions: names for six, strings for the rest

The six stay stored as `thumbs-up` … `thinking`; any other reaction is stored as its emoji string. The web app normalises before sending: an emoji equal to one of `REACTION_EMOJI` (compared without `fe0f`) is sent as its name. So no stored row changes and old clients see the six as before.

Server: `ElementReactions.known(value)` accepts the six names or a member of `EmojiSet` (the class reading `emoji.txt`, shared with `ElementCheck`). Before inserting, it counts the distinct emoji of that element and refuses a new one beyond 20 in the same transaction (`SELECT count(DISTINCT emoji) … FOR UPDATE` on the element row, which the insert already locks against deletion). The answer is a refusal with a reason that the web app shows. The `ORDER BY` for chips becomes: the six in their order, then by the first `created_at` of each emoji.

Migration `V<next>__any_emoji_reactions.sql` drops the `CHECK` on `element_reactions.emoji` and adds `CHECK (char_length(emoji) <= 32)`. The number is chosen at merge time; #71 (timer) may add a migration too, so the PR renumbers to the next free one and runs `mvnw clean verify`.

In the web app, "React" gets a seventh entry "More emoji…" that opens `PickerFrame` with only the emoji source (`ReactionPicker.tsx`, loaded lazily) as a popover at the bar, `onChoose` = give the reaction, no drag. `REACTION_EMOJI` stays for the mapping; chips and quick buttons draw with `<img>` from the set.

## Risks / Trade-offs

- [CC-BY needs a visible credit] → The credit sits in the emoji tab, in `LICENSE` next to the files and in the README.
- [Emoji 18 arrives on devices before Twemoji draws it] → Not offered until the set has it; a stored one the app cannot draw shows the placeholder. Updating the set is a dependency bump plus a regenerated, only-growing `emoji.txt`.
- [About 4,000 more small files, about 10 MB, in the image] → Similar to the icons; served as immutable assets, fetched one by one only when shown.
- [Unicode equivalence: the same emoji with or without `fe0f`] → The web app always sends the fully qualified form from the index; the server list holds fully qualified forms only and refuses the rest, so one emoji has one stored form.
- [Inlined SVG markup] → Only bodies from our build output, looked up by a validated key; never a string from a person.
- [Reactions from a client of the previous version] → It still sends only the six names, which stay valid; it would show other reactions by their raw string, which is acceptable for one release.

## Migration Plan

One release ships web app, server and migration together. The migration only relaxes a constraint, so it is safe on existing data. Rolling back requires deleting reactions that are not one of the six before restoring the old `CHECK`, and deleting emoji elements, which the older version does not know.
