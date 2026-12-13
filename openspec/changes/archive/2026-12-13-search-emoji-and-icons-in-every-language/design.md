# Design

## Emoji

`emojibase-data` ships `data.json` and `messages.json` for every app language. `scripts/emoji.mjs` keeps writing `index.json` (English, as today) and adds `names.json`:

```json
{ "de": { "groups": ["Smileys & Emotionen", …], "emoji": [["grinsendes Gesicht", ["gesicht", "grinsen"]], …] }, "fr": … }
```

The rows of each language follow the order of `index.json`. All seven languages together are about 260 KB gzipped, so `names.json` is loaded after `index.json`, in the background: the picker shows and searches English at once and the other languages as soon as they have come. If the file fails, the picker stays English.

Search: the words of the names in every language count as names (shown first), the keywords in every language and the shortcodes as keywords. The label of an emoji and the group names are those of the interface language, English until `names.json` has come.

## Icons

Material Design Icons have no translations. Two sources fill the gap:

- **Categories**: the 60 categories offered are translated in `scripts/iconWords.mjs`. They are the set's own data, like emoji groups, and therefore live with the set's build script rather than in `src/i18n/`; a unit test checks that every category of the set has all seven translations.
- **Dictionary**: about 150 common concepts, each with the English words that occur in icon names and aliases and the words of each language. A query word that starts a dictionary word stands for its English words too.

`icons.mjs` puts both into `index.json` as `translations: { de: { categories: [...], words: [[local, [english...]], ...] }, ... }` (some 30 KB). The category names in the picker come from the interface language.

Search: a query word matches an icon if it, or one of the English words it stands for, is part of the name, starts an alias or starts a category word (category words of all languages). Ranking stays name, alias, category.

## Words

`words()` becomes Unicode aware: lower case, NFKD with the marks removed, `ß` → `ss`, `ł` → `l`, split at everything that is not a letter or digit. Shortcodes keep their own matching.

## Not done

- No translated icon names: the label of an icon stays its English name.
- Languages beyond the eight app languages.
